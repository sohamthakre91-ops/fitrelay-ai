import {palette} from './motion.js'
import {recap} from './metrics.js'

export function story({$,dateKey,number,say,api,voice}){
  const canvas=$('story'),c=canvas.getContext('2d')
  let data,records=[],animation,record,url,stream,context,source,track,script,version=0
  const status=$('storyStatus'),month=$('month'),generate=$('addVoice')
  month.max=month.value=dateKey(new Date()).slice(0,7)

  function draw(fraction){
    const k=Math.min(3,Math.floor(fraction*4)),p=fraction*4-k
    const bg=k%2?palette.surface:palette.background,ink=palette.text
    c.fillStyle=bg;c.fillRect(0,0,720,1280)
    c.fillStyle=ink
    function label(text,x,y,size,weight='600',width=625){
      c.font=weight+' '+size+'px '+palette.type
      c.fillText(text,x,y,width)
    }
    label('///  FitRelay',46,94,47,'750')
    c.fillStyle=palette.accent
    label('0'+(k+1)+' / 04',554,91,28)
    label(data.month+'    /    TRAINING WRAPPED',48,161,25)
    if(!data.days){
      label('No workouts this month',44,475,55)
      c.fillStyle=ink
      label('Choose a month with saved sets.',46,548,36)
      return
    }
    c.save()
    c.translate(357,804);c.scale(.9,.68)
    for(let j=0;j<42;j++){
      c.beginPath()
      c.strokeStyle=palette.accent;c.lineWidth=2;c.globalAlpha=.19+.35*j/42
      c.ellipse(0,0,300+j*2,68+j*3,j*.042+fraction*4,0,Math.PI*2)
      c.stroke()
    }
    c.restore()
    const titles=['Training days','Volume in kg','Total reps','Most logged']
    const value=[data.days,number(data.volume),number(data.reps),data.top.toUpperCase()||'—'][k]
    c.fillStyle=ink
    label(titles[k],43,290,64,'600')
    const rise=Math.round(44*Math.pow(1-Math.min(1,p*4),3))
    c.fillStyle=palette.accent
    label(String(value),37,508+rise,k===3?104:218,'800')
    c.fillStyle=ink
    label([data.sets+' sets logged','Weight × reps × sets','Across '+data.days+' training '+(data.days===1?'day':'days'),data.topSets+' sets'][k],48,1138,36)
    c.fillStyle=palette.accent
    for(let i=0;i<4;i++){
      c.globalAlpha=.2;c.fillRect(46+i*160,1200,147,8)
      c.globalAlpha=1;c.fillRect(46+i*160,1200,147*(i<k?1:i===k?p:0),8)
    }
    if(track)label('NARRATED BY SARVAM BULBUL',46,1254,20)
  }

  function controls(busy){
    month.disabled=$('reelLang').disabled=busy
    generate.disabled=busy||!data?.days||!voice()
    $('playStory').disabled=$('exportStory').disabled=busy||!data?.days
  }
  function stop(){
    version++
    cancelAnimationFrame(animation)
    if(record?.state==='recording'){record.onstop=null;record.stop()}
    record=null
    source?.stop();source=null
    stream?.getTracks().forEach(t=>t.stop());stream=null
    controls(false)
    status.textContent=''
  }
  function resetLink(){
    if(url)URL.revokeObjectURL(url)
    url=null;$('downloadStory').hidden=true
    $('downloadStory').removeAttribute('href')
  }
  function update(rows){
    stop();resetLink()
    records=rows;track=null
    data=recap(rows,month.value)
    const {days,volume,reps,sets,top}=data
    script=days?'You trained on '+days+(days===1?' day. ':' days. ')+(volume?'Your training volume was '+Number(volume.toFixed(2))+' kilograms. ':'')+'You completed '+reps+(reps===1?' rep. ':' reps. ')+'Your most logged exercise was '+top+'.':''
    $('storySummary').textContent=days?days+(days===1?' day':' days')+' · '+sets+' sets · '+number(volume)+' kg':'Choose a month with saved workouts.'
    $('reelScript').textContent=script
    $('reelLang').textContent=($('activeLanguage').textContent||'English')+' ↗'
    $('voiceInfo').textContent=voice()?'Generate sends the script above to Sarvam '+(voice()==='en-IN'?'Bulbul v4 Flash':'Mayura + Bulbul v4 Flash')+' and uses credits. Otherwise the reel is silent.':'Add a Sarvam key to enable narration. Silent reels work offline.'
    generate.textContent='Generate narration'
    $('storyTime').value=0
    controls(false);draw(0)
  }
  $('reelLang').onclick=()=>$('chooseLanguage').click()
  generate.onclick=async()=>{
    if(track){update(records);return}
    const id=++version
    controls(true);status.textContent='Creating your voiceover…'
    try{
      context??=new AudioContext()
      await context.resume()
      const r=await api('storyVoice',{readout:script})
      const buffer=await context.decodeAudioData(Uint8Array.from(atob(r.audio),a=>a.charCodeAt(0)).buffer)
      if(id!==version)return
      track=buffer;resetLink()
      $('reelScript').textContent=r.text
      generate.textContent='Remove voiceover'
      $('voiceInfo').textContent='Bulbul v4 Flash · Preview and export reuse this recording without extra credits.'
      status.textContent='Voice ready. Check the narration before sharing.'
      draw(0)
    }catch(e){if(id===version)status.textContent=e.message+' Silent preview is still available.'}
    finally{if(id===version)controls(false)}
  }

  async function play(save){
    if(!data.days)return
    if(!save&&matchMedia('(max-width:800px)').matches)canvas.scrollIntoView({block:'center'})
    stop();controls(true)
    const id=version,duration=Math.max(12,(track?.duration||0)+.45)
    try{
      if(track){
        await context.resume()
        if(id!==version)return
        source=context.createBufferSource()
        source.buffer=track;source.connect(context.destination)
      }
      if(save){
        resetLink()
        stream=canvas.captureStream(30)
        if(track){
          const out=context.createMediaStreamDestination()
          source.connect(out);stream.addTrack(out.stream.getAudioTracks()[0])
        }
        const mime=['video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm','video/mp4'].find(m=>MediaRecorder.isTypeSupported(m))
        if(!mime)throw Error('Unsupported recorder')
        const chunks=[]
        record=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:4500000})
        record.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
        record.onerror=()=>{if(id===version){stop();say('Video recording failed. Try creating the video again.')}}
        record.onstop=()=>{
          if(id!==version)return
          record=null;stop()
          if(!chunks.length)return say('Empty capture. Try Chrome or Edge.')
          url=URL.createObjectURL(new Blob(chunks,{type:mime}))
          const a=$('downloadStory')
          a.href=url;a.download='FitRelay-'+data.month+(mime.startsWith('video/mp4')?'.mp4':'.webm')
          a.hidden=false;status.textContent='Ready. Review before sharing.'
        }
        record.start()
      }
      draw(0)
      const start=performance.now(),audioStart=context?.currentTime
      source?.start()
      const tick=now=>{
        const t=Math.max(0,track?context.currentTime-audioStart:(now-start)/1000)
        draw(Math.min(1,t/duration))
        $('storyTime').value=t/duration
        status.textContent=(save?'Exporting':'Playing')+' · '+Math.floor(t)+' / '+Math.ceil(duration)+' s'
        if(t<duration)animation=requestAnimationFrame(tick)
        else if(save)record.stop()
        else{stop();status.textContent='Preview complete.'}
      }
      animation=requestAnimationFrame(tick)
    }catch{stop();say('Playback or recording unavailable. Try Chrome or Edge.')}
  }
  month.onchange=()=>update(records)
  $('playStory').onclick=()=>play(false)
  $('exportStory').onclick=()=>play(true)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
  return {update,stop}
}
