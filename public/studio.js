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
  function showResult(){
    graph()
    if(matchMedia('(max-width:800px)').matches)$('axis').closest('.row').scrollIntoView({block:'start'})
  }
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
      showResult()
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
    showResult()
  }
  return {refresh,showHistory,visit:id=>{if(id!=='studio')release();else tab(page)}}
}
// Decode only on the guest route. The existing asset allowlist stays unchanged.
async function landingPhotos($){
  const data=$('landingPhotos').content.textContent
  const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0))
  const image=await createImageBitmap(new Blob([bytes],{type:'image/webp'}))
  for(const [i,id] of ['curlPhoto','restPhoto'].entries()){
    const canvas=$(id)
    canvas.width=image.width
    canvas.height=Math.floor(image.height/2)
    canvas.getContext('2d').drawImage(image,0,i*canvas.height,image.width,canvas.height,0,0,image.width,canvas.height)
  }
  image.close()
}

function curlDemo($,motion){
  const button=$('liftWeight'),hero=button.closest('.repHero')
  let drag=null,ignoreClick=false
  function finish(complete){
    hero.classList.toggle('complete',complete)
    $('repScore').firstElementChild.textContent=complete?'01':'00'
    $('repHint').textContent=complete?'Rep complete · Tap to reset':'Drag up or tap the weight ↑'
    button.setAttribute('aria-label',complete?'Reset the rep':'Lift the dumbbell')
    button.style.setProperty('--lift',complete&&!motion.matches?'-90%':'0px')
  }
  button.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return
    ignoreClick=false
    drag={id:e.pointerId,y:e.clientY,x:e.clientX,done:hero.classList.contains('complete')}
    button.setPointerCapture(e.pointerId)
  }
  button.onpointermove=e=>{
    if(drag?.id!==e.pointerId||drag.done||motion.matches)return
    const rise=Math.min(button.clientHeight*.7,Math.max(0,drag.y-e.clientY))
    button.style.setProperty('--lift',-rise+'px')
  }
  button.onpointerup=e=>{
    if(drag?.id!==e.pointerId)return
    const rise=drag.y-e.clientY,tap=Math.hypot(rise,drag.x-e.clientX)<9
    const lifted=rise>=Math.min(44,button.clientHeight*.4)
    finish(tap?!drag.done:drag.done||lifted)
    ignoreClick=true
    drag=null
  }
  button.onpointercancel=button.onlostpointercapture=()=>{
    if(drag)finish(drag.done)
    drag=null
  }
  button.onclick=e=>{
    if(!ignoreClick||!e.detail)finish(!hero.classList.contains('complete'))
    ignoreClick=false
  }
}

export function intro($,mode){
  const splash=$('splash')
  const motion=matchMedia('(prefers-reduced-motion: reduce)')
  landingPhotos($).catch(()=>$('splash').classList.add('noPhotos'))
  curlDemo($,motion)
  $('storyStart').onclick=()=>$('enterStudio').click()
  // Fit the real headline text when Impact falls back to a wider mobile font.
  const headings=splash.querySelectorAll('h1,h2')
  const fit=new ResizeObserver(()=>{
    const mobile=matchMedia('(max-width:760px)').matches
    for(const title of headings){
      const fraction=mobile ? .91 : title.tagName==='H1' ? .41 : .42
      const available=splash.querySelector('.landing').clientWidth*fraction
      title.style.transform='scaleX('+Math.min(1,available/title.offsetWidth)+')'
    }
  })
  headings.forEach(title=>fit.observe(title))
  fit.observe(splash)
  const row=$('liftExample').querySelector('.exampleLog')
  const observer=new IntersectionObserver(entries=>{
    if(!entries[0].isIntersecting)return
    if(!motion.matches&&!paused){
      row.animate([{opacity:0,transform:'translateY(-24px) scale(.94)'},{opacity:1,transform:'none'}],{duration:680,easing:'ease-out'})
    }
    observer.disconnect()
  },{threshold:.65})
  observer.observe($('liftExample'))
  const clip=$('customFilm'),signal=$('signal'),ctx=signal.getContext('2d')
  let url,frame,paused=false
  splash.hidden=false
  $('auth').hidden=true
  const animate=ms=>{
    if(!ctx)return
    const phase=ms/470
    ctx.clearRect(0,0,800,112)
    ctx.fillStyle=palette.accent
    for(let j=0;j<64;j++){
      const envelope=Math.sin(Math.PI*j/64)**.75
      const h=8+Math.abs(Math.sin(j*.27+phase)*Math.cos(j*.61-phase*.3))*100*envelope
      ctx.beginPath()
      ctx.roundRect(j*12.5,56-h/2,7,h,4)
      ctx.fill()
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
  motion.onchange=()=>{if(!splash.hidden)pause(motion.matches)}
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
    observer.disconnect()
    fit.disconnect()
    motion.onchange=null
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
