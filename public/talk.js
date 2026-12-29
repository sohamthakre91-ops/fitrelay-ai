export function setupTalk({$,blocked,view,quiet}){
  const modal=$('talkDialog'),start=$('talkStart'),status=$('talkStatus'),clock=$('talkClock')
  let call
  function end(message){
    const c=call
    call=null
    if(c){
      clearInterval(c.timer)
      c.mic?.disconnect()
      c.stream?.getTracks().forEach(t=>t.stop())
      c.socket?.close()
      c.ctx?.close().catch(()=>{})
    }
    start.textContent='Start conversation'
    status.textContent=message
  }
  $('talkOpen').onclick=()=>{
    clock.textContent='02:00'
    start.hidden=blocked()
    status.textContent=blocked()?'Check today’s readiness before training.':'Use headphones for a clearer conversation.'
    modal.showModal()
  }
  $('talkClose').onclick=()=>{end('');modal.close()}
  $('talkManual').onclick=()=>{end('');modal.close();view('plan')}
  modal.onclose=()=>end('')
  window.addEventListener('pagehide',()=>end('Call ended.'))
  start.onclick=async()=>{
    if(call)return end('Call ended. No workout saved.')
    if(blocked())return
    quiet()
    const c=call={sources:new Set(),next:0,live:false}
    const failure=()=>{if(call===c)end('Coach unavailable. Open the manual planner instead.')}
    start.textContent='End call'
    status.textContent='Allow microphone access to connect.'
    try{
      c.ctx=new AudioContext({sampleRate:16000})
      await c.ctx.resume()
      if(call!==c)return
      await c.ctx.audioWorklet.addModule('/mic-worklet.js')
      if(call!==c)return
      const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,channelCount:1}})
      if(call!==c){stream.getTracks().forEach(t=>t.stop());return}
      c.stream=stream
      stream.getAudioTracks()[0].onended=failure
      const mic=c.mic=new AudioWorkletNode(c.ctx,'coach-mic')
      mic.port.onmessage=e=>{
        if(c.live&&c.socket.readyState===WebSocket.OPEN&&c.socket.bufferedAmount<64000)c.socket.send(e.data)
      }
      c.ctx.createMediaStreamSource(stream).connect(mic)
      mic.connect(c.ctx.destination)
      const socket=c.socket=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/coach')
      socket.binaryType='arraybuffer'
      status.textContent='Connecting to FitRelay Coach…'
      const until=Date.now()+120000
      c.timer=setInterval(()=>{
        const left=Math.max(0,Math.ceil((until-Date.now())/1000))
        clock.textContent='0'+Math.floor(left/60)+':'+String(left%60).padStart(2,'0')
        if(!left)end('Two minutes complete. No workout saved.')
      },250)
      socket.onclose=e=>{
        if(call!==c)return
        if(e.code===1000)end('Call ended. No workout saved.')
        else if(e.code===1013)end('Busy or limit reached. Use the manual planner.')
        else failure()
      }
      socket.onmessage=({data})=>{
        if(call!==c)return
        if(data==='ready'){
          c.live=true
          status.textContent='Connected · Microphone on'
          return
        }
        if(data==='interrupt'){
          for(const source of c.sources)source.stop()
          c.next=0
          return
        }
        const samples=new Int16Array(data,2)
        if(!samples.length)return
        const buffer=c.ctx.createBuffer(1,samples.length,new DataView(data).getUint16(0,true))
        const channel=buffer.getChannelData(0)
        for(let i=0;i<samples.length;i++)channel[i]=samples[i]/32768
        const source=c.ctx.createBufferSource()
        source.buffer=buffer
        source.connect(c.ctx.destination)
        c.sources.add(source)
        source.onended=()=>c.sources.delete(source)
        c.next=Math.max(c.next,c.ctx.currentTime)
        source.start(c.next)
        c.next+=buffer.duration
      }
    }catch{failure()}
  }
}
