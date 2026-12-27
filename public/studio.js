import {palette} from './motion.js'
import {range} from './metrics.js'
import {mirror} from './mirror.js'
import {story} from './story.js'
export function startStudio(ctx){
  const {$,api,say,view,dateKey,number}=ctx
  const vision=mirror(ctx),wrap=story(ctx)
  let page='insights',rows=[],mic,timeout,serial=0,online=false
  const askHelp=$('askHint').textContent
  const tabs=['insights','mirror','stories']
  function release(){
    vision.stop();wrap.stop()
    serial++
    if(mic?.state==='recording')mic.stop()
    $('askMic').textContent='Record'
    $('askRun').textContent='Show chart ↗'
    $('askRun').disabled=$('askMic').disabled=!online
  }
  function tab(name){
    release()
    page=name
    if($('studio').scrollTop)$('studio').scrollTop=0
    for(const item of tabs){
      $(item+'Pane').hidden=item!==page
      $(item+'Tab').setAttribute('aria-pressed',String(item===page))
    }
    if(page==='stories')wrap.update(rows)
  }
  for(const name of tabs)$(name+'Tab').onclick=()=>tab(name)
  for(const [id,name] of Object.entries({jumpAsk:'insights',jumpMirror:'mirror',jumpStory:'stories'})){
    $(id).onclick=()=>{view('studio');tab(name)}
  }
  function graph(){
    const stats=range(rows,{metric:$('measure').value,days:Number($('windowDays').value),exercise:$('liftFilter').value},dateKey(new Date()))
    $('axis').textContent=stats.label+' / '+(stats.exercise||'All exercises')
    $('totalNow').textContent=number(stats.total)
    const diff=stats.total-stats.before
    $('then').textContent=(diff>0?'+':'')+number(diff)+' vs prior '+stats.days+' days ('+number(stats.before)+')'
    const plot=$('plot'),peak=Math.max(...stats.current.map(x=>x.value),1)
    plot.replaceChildren()
    plot.nextElementSibling.hidden=!stats.total
    $('then').hidden=$('totalNow').hidden=!stats.total
    if(!stats.total){
      const empty=document.createElement('p')
      empty.className='empty'
      empty.textContent=!rows.length?'Save your first workout on Home to see your chart.':$('measure').value==='volume'?'No weighted sets in this window. Choose Sets to include bodyweight exercises.':'No matches. Choose a different time window.'
      plot.append(empty)
      $('detail').textContent=''
      return
    }
    for(const day of stats.current){
      const bar=document.createElement('button')
      bar.title=day.date+' · '+number(day.value)+' '+stats.label
      bar.setAttribute('aria-label',bar.title)
      bar.dataset.day=day.date.slice(-2)
      const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
      svg.setAttribute('width','100%');svg.setAttribute('height','170')
      svg.setAttribute('viewBox','0 0 54 170')
      svg.setAttribute('preserveAspectRatio','none')
      const rect=document.createElementNS(svg.namespaceURI,'rect')
      const height=4+164*day.value/peak
      for(const [key,val] of Object.entries({x:0,width:54,height,y:170-height,rx:4,fill:day.value?palette.accent:palette.border}))rect.setAttribute(key,val)
      svg.append(rect);bar.append(svg);plot.append(bar)
      bar.onclick=bar.onfocus=bar.onmouseenter=()=>$('detail').textContent=bar.title
    }
    $('earliest').textContent=stats.current[0].date
    $('detail').textContent='Select a bar for daily values.'
  }
  for(const id of ['measure','windowDays','liftFilter'])$(id).onchange=graph
  $('askRun').onclick=async()=>{
    const text=$('askInput').value.trim()
    if(!text){$('askInput').focus();return say('Enter a question to show your chart.')}
    const id=++serial
    $('askMic').disabled=$('askRun').disabled=true
    $('askHint').textContent=askHelp
    $('askRun').textContent='Reading…'
    try{
      const filters=await api('insight',{text})
      if(id!==serial)return
      $('measure').value=filters.metric
      $('windowDays').value=filters.days
      $('liftFilter').value=filters.exercise
      graph()
    }catch(e){$('askHint').textContent='Could not read the question. Choose your filters below.'}finally{if(id===serial){
      $('askRun').textContent='Show chart ↗'
      $('askMic').disabled=$('askRun').disabled=false
    }}
  }
  $('askMic').onclick=async()=>{
    if(mic?.state==='recording'){mic.stop();return}
    const id=++serial
    let stream
    $('askMic').disabled=$('askRun').disabled=true
    try{
      stream=await navigator.mediaDevices.getUserMedia({audio:true})
      if(id!==serial){stream.getTracks().forEach(t=>t.stop());return}
      const chunks=[]
      const recorder=mic=new MediaRecorder(stream,{mimeType:MediaRecorder.isTypeSupported('audio/webm')?'audio/webm':'audio/mp4'})
      recorder.ondataavailable=e=>chunks.push(e.data)
      recorder.onstop=async()=>{
        clearTimeout(timeout);stream.getTracks().forEach(t=>t.stop())
        if(id!==serial)return
        $('askMic').disabled=true
        $('askMic').textContent='Listening…'
        try{
          const out=await api('listen',new Blob(chunks,{type:recorder.mimeType}))
          if(id===serial)$('askInput').value=out.transcript
        }catch(e){say(e.message)}finally{if(id===serial){
          $('askMic').disabled=$('askRun').disabled=false
          $('askMic').textContent='Record'
        }}
      }
      recorder.start()
      $('askMic').disabled=false;$('askMic').textContent='Stop'
      timeout=setTimeout(()=>{if(recorder.state==='recording')recorder.stop()},16000)
    }catch{stream?.getTracks().forEach(t=>t.stop());say('Microphone unavailable. Type instead.');$('askMic').disabled=$('askRun').disabled=false}
  }
  const refresh=(logs,hasKey)=>{
    rows=logs;online=hasKey
    $('askMic').disabled=$('askRun').disabled=!online
    const select=$('liftFilter'),old=select.value
    select.replaceChildren(new Option('All exercises',''))
    for(const name of new Set(rows.map(r=>r.exercise)))select.add(new Option(name,name))
    if(rows.some(r=>r.exercise===old))select.value=old
    graph();wrap.update(rows)
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&mic?.state==='recording')release()})
  tab('insights')
  function showHistory(text,filters){
    view('studio')
    tab('insights')
    $('askInput').value=text
    $('measure').value=filters.metric
    $('windowDays').value=filters.days
    $('liftFilter').value=filters.exercise
    graph()
  }
  return {refresh,showHistory,visit:id=>{if(id!=='studio')release();else tab(page)}}
}
export function intro($,mode){
  const splash=$('splash'),clip=$('customFilm'),signal=$('signal'),ctx=signal.getContext('2d')
  let url,frame,paused=false
  splash.hidden=false
  $('auth').hidden=true
  const animate=ms=>{
    if(!ctx)return
    const phase=ms/550
    ctx.clearRect(0,0,340,128)
    for(let j=0;j<48;j++){
      const h=5+Math.abs(Math.sin(j*.29+phase)*Math.cos(j*.14-phase*.5))*86
      ctx.fillStyle=j%8===0?palette.text:palette.accent;ctx.fillRect(j*7,64-h/2,3,h)
    }
    if(!paused)frame=requestAnimationFrame(animate)
  }
  function pause(p){
    paused=p;splash.classList.toggle('paused',p)
    $('playFilm').textContent=p?'▶':'Ⅱ'
    $('playFilm').setAttribute('aria-label',p?'Play animation':'Pause animation')
    cancelAnimationFrame(frame)
    if(p)clip.pause()
    else{if(url)clip.play().catch(()=>{});animate(performance.now())}
  }
  $('enterStudio').onclick=()=>done(true)
  $('skipIntro').onclick=()=>done(false)
  if(ctx)animate(0)
  pause(!ctx||matchMedia('(prefers-reduced-motion: reduce)').matches)
  $('playFilm').onclick=()=>pause(!paused)
  $('selectFilm').onclick=()=>$('userFilm').click()
  $('userFilm').onchange=e=>{
    const file=e.target.files[0];if(!file)return
    if(url)URL.revokeObjectURL(url)
    url=URL.createObjectURL(file)
    clip.src=url;clip.hidden=false
    clip.onerror=()=>{clip.hidden=true;$('selectFilm').textContent='Try MP4'}
    pause(false)
  }
  function done(create){
    splash.hidden=true
    $('auth').hidden=false
    mode(create)
    window.scrollTo(0,0)
    $('name').focus({preventScroll:true})
    pause(true)
    clip.removeAttribute('src');clip.load()
    if(url)URL.revokeObjectURL(url)
  }
}
