import {illustrate} from './motion.js'
export function sessionPlayer({$,api,openDraft,voice,quiet,history}){
  const modal=$('session'),clip=$('sessionClip'),listen=$('listenSession')
  const toggle=$('toggleSession'),notice=$('sessionNotice'),queue=$('sessionQueue')
  let blocks=[],index=0,interval,deadline=0,audio,revision=0,pending=null
  const art=$('exerciseArt'), reduced=matchMedia('(prefers-reduced-motion: reduce)')
  let frame
  function animate(){
    const b=current()
    if(!deadline||b.url||reduced.matches)return
    const elapsed=b.minutes*60000-(deadline-performance.now())
    if(illustrate(art,b.name,(1-Math.cos(elapsed*Math.PI/1600))/2))frame=requestAnimationFrame(animate)
  }
  reduced.onchange=()=>{cancelAnimationFrame(frame);if(deadline)animate()}
  const current=()=>blocks[index]
  const hint=()=>voice()?'Sends this cue to Sarvam for speech. First play uses credits.':'Voice needs a Sarvam key. The timer works offline.'
  function paint(){
    const b=current(),s=Math.ceil(b.left/1000)
    $('sessionClock').textContent=[Math.floor(s/60),s%60].map(n=>String(n).padStart(2,'0')).join(':')
    $('sessionFill').style.width=100*(1-b.left/(b.minutes*60000))+'%'
    toggle.textContent=deadline?'Ⅱ Pause':!b.left?'Restart timer':b.left===b.minutes*60000?'Start timer':'Resume'
  }
  function pause(){
    cancelAnimationFrame(frame)
    clearInterval(interval)
    if(deadline)current().left=Math.max(0,deadline-performance.now())
    deadline=0
    clip.pause()
    paint()
  }
  function silence(){
    revision++
    audio?.pause();audio=null
    listen.disabled=!voice()
    listen.textContent='▶ Hear cue'
  }
  function tick(){
    const b=current()
    b.left=Math.max(0,deadline-performance.now())
    if(!b.left){
      pause()
      notice.textContent='Block ended. Review your sets or move on.'
    }else paint()
  }
  toggle.onclick=()=>{
    if(deadline)return pause()
    if(matchMedia('(max-width:800px)').matches)modal.scrollTop=0
    const b=current()
    if(!b.left)b.left=b.minutes*60000
    deadline=performance.now()+b.left
    interval=setInterval(tick,200)
    if(b.url)clip.play().catch(()=>{})
    else animate()
    tick()
  }
  function renderQueue(){
    queue.replaceChildren()
    blocks.forEach((b,i)=>{
      const btn=document.createElement('button'),detail=document.createElement('span')
      btn.textContent=String(i+1).padStart(2,'0')+'   '+b.name
      detail.textContent=b.logged?b.logged+' sets saved':b.minutes+' min'
      btn.append(detail)
      btn.setAttribute('aria-current',String(i===index))
      btn.onclick=()=>select(i)
      queue.append(btn)
    })
  }
  function select(i){
    pause();silence()
    index=i
    const b=current()
    $('moveName').textContent=b.name
    $('sessionGear').textContent=b.gear+'   /   '+b.minutes+' min'
    $('sessionPosition').textContent='Block '+(i+1)+' of '+blocks.length
    $('nextSession').textContent=i===blocks.length-1?'Finish session ✓':'Next exercise →'
    const last=history().find(l=>l.exercise.toLowerCase()===b.name.toLowerCase())
    b.cue??=b.name+'. You have '+b.minutes+' minutes, including breaks.'+
      (b.sets?' Light session. Aim for one set.':last?' Last time you logged '+last.sets+' sets of '+last.reps+' reps.':' Log your sets when you finish.')
    $('sessionCue').textContent=b.translation||b.cue
    notice.textContent=b.sound?'Voice ready. Replay uses no extra credits.':hint()
    clip.hidden=!b.url
    art.hidden=!!b.url
    if(!b.url)illustrate(art,b.name,.55)
    if(b.url)clip.src=b.url
    else{clip.removeAttribute('src');clip.load()}
    $('pickSessionClip').textContent=b.url?'Remove clip':'+ Your clip'
    renderQueue();paint()
    modal.scrollTop=0
  }
  listen.onclick=async()=>{
    if(audio&&!audio.paused){silence();return}
    const b=current(),id=++revision
    listen.disabled=true
    try{
      if(!b.sound){
        notice.textContent='Preparing your cue…'
        const result=await api('sessionVoice',{readout:b.cue})
        if(id!==revision)return
        b.sound=result.audio;b.translation=result.text
        $('sessionCue').textContent=b.translation
      }
      audio=new Audio('data:audio/wav;base64,'+b.sound)
      audio.onended=()=>{if(id===revision)silence()}
      await audio.play()
      if(id!==revision)return
      listen.textContent='■ Stop voice'
      notice.textContent='Replay uses no extra credits.'
    }catch(e){if(id===revision)notice.textContent=e.message}
    finally{if(id===revision)listen.disabled=false}
  }
  $('pickSessionClip').onclick=()=>{
    const b=current()
    if(b.url){URL.revokeObjectURL(b.url);b.url=null;select(index)}
    else{pause();$('sessionFile').click()}
  }
  $('sessionFile').onchange=e=>{
    const f=e.target.files[0]
    if(!f)return
    e.target.value=''
    current().url=URL.createObjectURL(f)
    select(index)
    notice.textContent='Press the timer to play your clip.'
  }
  clip.onerror=()=>{if(modal.open&&current()?.url)notice.textContent='Cannot play this file. Remove it and try another video.'}
  $('logSession').onclick=()=>{
    pause();silence()
    pending=current()
    openDraft({exercise:pending.name,weightKg:pending.gear==='Bodyweight'?0:undefined},'Only enter completed sets. The session clock is paused.')
  }
  $('editor').addEventListener('close',()=>{pending=null})
  function saved(row){
    if(!pending||!modal.open)return
    if(row.exercise.toLowerCase()===pending.name.toLowerCase())pending.logged+=row.sets
    pending=null;renderQueue()
    notice.textContent='Saved '+row.sets+' × '+row.reps+' · '+row.exercise+'.'
  }
  $('nextSession').onclick=()=>index+1<blocks.length?select(index+1):modal.close()
  $('exitSession').onclick=()=>modal.close()
  modal.onclose=()=>{
    pause();silence()
    for(const b of blocks)if(b.url)URL.revokeObjectURL(b.url)
    clip.removeAttribute('src');clip.load()
    blocks=[];pending=null
  }
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden&&modal.open){pause();silence();notice.textContent='Paused while away.'}
  })
  function open(plan){
    quiet()
    index=0
    blocks=plan.map(b=>({...b,left:b.minutes*60000,logged:0}))
    $('sessionLanguage').textContent='Sarvam coach · '+$('activeLanguage').textContent
    $('sessionMeta').textContent=blocks.reduce((n,b)=>n+b.minutes,0)+' min   /   Session queue'
    modal.showModal();select(0)
  }
  $('quickSession').onclick=()=>open(['Air squat','Wall push-up'].map(name=>({name,gear:'Bodyweight',minutes:5})))
  return {open,saved}
}
