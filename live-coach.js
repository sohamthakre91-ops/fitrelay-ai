import WebSocket,{WebSocketServer} from 'ws'
import {randomUUID} from 'node:crypto'
import {exerciseNames} from './coach.js'

// Only internal step labels and numeric HTTP/WebSocket codes leave this module.
function failure(step,status){
  console.warn('coach.'+step,Number.isInteger(status)?status:0)
}

export function voiceConfig(env){
  const ids=['ORG_ID','WORKSPACE_ID','APP_ID'].map(k=>env['SARVAM_VOICE_'+k]?.trim())
  const key=env.SARVAM_VOICE_AGENT_KEY?.trim()
  if(!key||ids.some(id=>!id||!/^[-\w]{1,100}$/.test(id)))return null
  const [org,workspace,app]=ids
  return {key,url:`https://apps.sarvam.ai/api/app-runtime/orgs/${org}/workspaces/${workspace}/apps/${app}/url?interaction_type=call`}
}

// Only catalog names and validated workout numbers can enter the spoken context.
export function greeting(rows){
  const recent=rows.find(row=>exerciseNames.some(n=>n.toLowerCase()===row.exercise.toLowerCase()))
  if(!recent)return 'Hi, main FitRelay Coach hoon. Aaj kitna time hai aur kya train karna hai?'
  const lift=exerciseNames.find(n=>n.toLowerCase()===recent.exercise.toLowerCase())
  return `Hi, main FitRelay Coach hoon. Your recent ${lift} was ${recent.sets} sets of ${recent.reps} reps${recent.weightKg?' at '+recent.weightKg+' kilograms':''}. Want to plan a session around that or train something else?`
}

export function attachCoach(server,{agent,origin,sessions,db,metered,checkRate}){
  if(!agent)return
  const wss=new WebSocketServer({noServer:true,maxPayload:8192,perMessageDeflate:false})
  const active=new Set()
  server.on('upgrade',(req,socket,head)=>{
    socket.on('error',()=>socket.destroy())
    const sid=req.headers.cookie?.match(/(?:^|; )fit=([a-f0-9]{64})/)?.[1]
    const session=sessions.get(sid)
    const valid=()=>session&&session===sessions.get(sid)&&session.until>Date.now()
    if(req.url!=='/coach'||req.headers.origin!==(origin||'http://'+req.headers.host)||!valid()){
      if(req.url==='/coach')failure(valid()?'origin':'session',403)
      socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n')
      return
    }
    wss.handleUpgrade(req,socket,head,client=>{
      const owner=session.id
      client.on('error',()=>client.terminate())
      if(active.has(owner)||active.size>=10){
        failure('capacity',1013)
        return client.close(1013,'Busy')
      }
      active.add(owner)
      let upstream,ended=false,ready=false,bytes=0,windowStart=Date.now()
      const deadline=setTimeout(()=>stop(1000,'Time limit'),Math.min(agent.timeoutMs??120000,120000))
      const watch=setInterval(()=>{if(!valid())stop(1008,'Sign in again','session')},1000)
      const startup=setTimeout(()=>stop(1011,'No audio','audio-timeout'),20000)
      function stop(code=1000,reason='Ended',step,status=code){
        if(ended)return
        if(code!==1000&&step)failure(step,status)
        ended=true
        active.delete(owner)
        clearTimeout(deadline)
        clearTimeout(startup)
        clearInterval(watch)
        upstream?.close()
        client.close(code,reason)
      }
      client.on('close',()=>stop())
      client.on('message',(data,binary)=>{
        if(!ready||ended)return
        if(Date.now()-windowStart>=1000){windowStart=Date.now();bytes=0}
        bytes+=data.length
        if(!valid())return stop(1008,'Sign in again','session')
        if(!binary||data.length%2)return stop(1008,'Invalid audio','audio-format')
        if(bytes>64000)return stop(1008,'Invalid audio','audio-rate')
        if(upstream.bufferedAmount<128000)send('client.media.audio_chunk',{
          format:'audio/wav',sample_rate:16000,audio_base64:data.toString('base64')
        })
      })
      function send(type,fields){
        if(upstream.readyState===WebSocket.OPEN)upstream.send(JSON.stringify({type,origin:'client',timestamp:Date.now()/1000,...fields}))
      }
      let stage='quota'
      async function connect(){
        checkRate()
        stage='signed-url'
        const response=await metered(owner)(agent.url,{headers:{'X-API-Key':agent.key},redirect:'error',signal:AbortSignal.timeout(10000)})
        if(response.status===429)return stop(1013,'Provider busy',stage,response.status)
        if([401,403,404].includes(response.status))return stop(1011,'Agent access',stage,response.status)
        if(!response.ok)return stop(1011,'Agent request',stage,response.status)
        stage='signed-response'
        const {url}=await response.json()
        if(ended||!valid())return stop()
        if(new URL(url).origin!=='wss://apps.sarvam.ai')return stop(1011,'Invalid connection','signed-response')
        const signed=url+(url.includes('?')?'&':'?')+'user_identifier='+randomUUID()+'&user_identifier_type=custom&input_sample_rate=16000&output_sample_rate=16000&interaction_type=call'
        stage='greeting'
        const rows=db.prepare('SELECT exercise,sets,reps,weightKg FROM logs WHERE owner=? ORDER BY day DESC,id DESC LIMIT 20').all(owner)
        const intro=greeting(rows)
        stage='agent-connect'
        upstream=agent.connect?.(signed)??new WebSocket(signed,{handshakeTimeout:8000,maxPayload:1048576})
        upstream.on('error',()=>stop(1011,'Agent connection',ready?'agent-stream':'agent-connect'))
        upstream.on('close',code=>stop(ready&&code===1000?1000:1011,'Agent disconnected','agent-close',code))
        upstream.on('open',()=>{
          send('client.action.interaction_start',{
            agent_variables:{user_name:'Athlete',call_summary:'',call_outcome:''},initial_bot_message:intro
          })
          ready=true
          client.send('ready')
        })
        upstream.on('message',raw=>{
          if(ended)return
          try{
            const msg=JSON.parse(raw)
            if(msg.type==='server.system.ping')send('client.system.pong',{event_id:msg.event_id})
            if(msg.type==='server.action.interaction_end')return stop()
            if(msg.type==='server.event.user_interrupt')client.send('interrupt')
            if(msg.type!=='server.media.audio_chunk'||!msg.audio_base64)return
            if(![8000,16000,22050,24000,48000].includes(msg.sample_rate))return stop(1011,'Unsupported audio','audio-format')
            clearTimeout(startup)
            if(client.bufferedAmount>256000)return stop(1011,'Slow connection','backpressure')
            const pcm=Buffer.from(msg.audio_base64,'base64')
            const rate=Buffer.alloc(2)
            // The SDK plays PCM at the negotiated rate, even for silence marked 8 kHz.
            rate.writeUInt16LE(16000)
            client.send(Buffer.concat([rate,pcm]))
          }catch{stop(1011,'Invalid response','agent-response')}
        })
      }
      connect().catch(e=>stop(e.status===429?1013:1011,e.status===429?'Limit reached':'Coach unavailable',e.status===429?'quota':stage,e.status??1011))
    })
  })
}
