import {palette} from './motion.js'
import {armReading,CurlTracker} from './curls.js'
import {angle,RepCounter} from './metrics.js'
export function mirror({$,openDraft}){
  const video=$('camera'),overlay=$('skeleton'),ctx=overlay.getContext('2d'),status=$('poseMessage')
  let counter,engine,stream,url,frame,epoch=0,running=false,lastTime=-1,side,missed=0
  const cue=document.createElement('small')
  cue.hidden=true
  $('liveMode').parentElement.append(cue)
  const edges=[[11,12],[11,13],[13,15],[12,14],[14,16],[11,23],[12,24],[23,24],[23,25],[25,27],[24,26],[26,28]]
  function drawCount(){
    $('repCount').textContent=String(counter.count).padStart(2,'0')
    $('logSet').disabled=counter.count<1
  }
  function reset(){
    const curl=$('move').value==='Biceps curl'
    status.textContent=curl?'Keep shoulder, elbow and wrist in frame. Start with arm extended. Auto watches both arms.':'Keep the whole leg visible. Start standing.'
    cue.hidden=true
    if(running)$('liveMode').textContent=url?'LOCAL VIDEO':'LIVE'
    counter=curl?new CurlTracker():new RepCounter('Squat')
    side=null;missed=0
    drawCount()
  }

  reset()
  $('move').onchange=$('resetCounter').onclick=reset
  $('side').onchange=()=>{const n=counter.count;reset();counter.count=n;drawCount()}
  $('minus').onclick=()=>{counter.count=Math.max(0,counter.count-1);drawCount()}
  $('plus').onclick=()=>{counter.count++;drawCount()}
  function stop(){
    cue.hidden=true
    epoch++;running=false;cancelAnimationFrame(frame)
    stream?.getTracks().forEach(t=>t.stop());stream=null
    video.pause();video.srcObject=null;video.removeAttribute('src');video.load()
    if(url)URL.revokeObjectURL(url)
    url=null
    ctx.clearRect(0,0,overlay.width,overlay.height)
    $('standby').hidden=false
    $('live').textContent='Start camera'
    $('liveMode').textContent='CAMERA OFF'
    $('filePick').disabled=false
    $('stage').classList.remove('selfie')
    lastTime=-1
  }
  async function load(){
    if(engine)return engine
    engine=import('/vision.mjs').then(async({FilesetResolver,PoseLandmarker})=>{
      const files=await FilesetResolver.forVisionTasks('/wasm')
      return PoseLandmarker.createFromOptions(files,{baseOptions:{modelAssetPath:'/pose.task',delegate:'CPU'},runningMode:'VIDEO',numPoses:1,minPoseDetectionConfidence:0.55,minTrackingConfidence:0.55})
    }).catch(e=>{engine=null;throw e})
    return engine
  }
  $('loadPose').onclick=async()=>{
    $('loadPose').disabled=true
    status.textContent='Loading pose model…'
    try{await load();if(!running)status.textContent='Local pose model ready. Select camera or video.'}
    catch{status.textContent='Model could not start. Use a current Chrome or Edge browser with WebAssembly enabled.'}
    finally{$('loadPose').disabled=false}
  }
  function process(marks,ms,world){
    const w=video.videoWidth,h=video.videoHeight
    if(overlay.width!==w||overlay.height!==h){overlay.width=w;overlay.height=h}
    ctx.clearRect(0,0,w,h)
    const pts=(marks||[]).map(p=>({x:p.x*w,y:p.y*h,v:Math.min(p.visibility??1,p.presence??1)}))
    let current
    if(counter instanceof CurlTracker){
      const readings=[0,1].map(i=>armReading(pts,world,i))
      const choice=$('side').value
      const hint=counter.update(readings,ms,choice)
      cue.hidden=false
      cue.textContent=readings.map((r,i)=>choice!=='auto'&&i!==Number(choice)?'':(i===0?'L ':'R ')+(r?Math.round(r.deg)+'°':'—')).filter(Boolean).join(' / ')
      const visible=readings.some((r,i)=>r&&(choice==='auto'||i===Number(choice)))
      current=choice==='auto'?[11,12,13,14,15,16]:[11,13,15].map(i=>i+Number(choice))
      $('liveMode').textContent=ms<counter.flashUntil?'REP +1':visible?'CURL · TRACKING':'FIND ARM'
      status.textContent=visible?hint:'Arm not detected. Show shoulder, elbow and wrist together. Try a side view.'
    }else{
    const ids=[23,25,27]
    const quality=i=>Math.min(...ids.map(k=>pts[k+i]?.v||0))
    const choice=$('side').value
    if(choice!=='auto')side=Number(choice)
    if(side==null)side=quality(0)>=quality(1)?0:1
    current=ids.map(k=>k+side)
    const angleNow=quality(side)>=.6?angle(...current.map(k=>pts[k])):null
    if(angleNow===null){
      if(++missed>10){side=null;counter.reset()}
      status.textContent='Move into frame. Keep the whole moving limb visible.'
    }else{
      missed=0
      status.textContent=(side===0?'Left':'Right')+' · '+Math.round(angleNow)+'° · '+({ready:'Waiting for extended position',lower:'Tracking bend',return:'Tracking return'})[counter.phase]
    }
    counter.sample(angleNow,ms)
    }
    drawCount()
    for(const [a,b] of edges){
      if(!pts[a]||Math.min(pts[a].v,pts[b].v)<.55)continue
      ctx.strokeStyle=current.includes(a)&&current.includes(b)?palette.accent:palette.secondary
      ctx.lineWidth=Math.max(2,w/230);ctx.lineCap='round'
      ctx.beginPath();ctx.moveTo(pts[a].x,pts[a].y);ctx.lineTo(pts[b].x,pts[b].y);ctx.stroke()
    }
    for(const k of current){
      if(!pts[k]||pts[k].v<.45)continue
      ctx.fillStyle=palette.accent;ctx.beginPath();ctx.arc(pts[k].x,pts[k].y,Math.max(4,w/110),0,7);ctx.fill()
    }
  }
  async function start(file){
    stop();reset()
    const id=epoch
    running=true
    $('live').textContent='Stop'
    $('filePick').disabled=true
    status.textContent='Preparing local pose tracking…'
    try{
      const model=await load()
      if(epoch!==id)return
      if(file){
        url=URL.createObjectURL(file)
        video.src=url
      }else{
        status.textContent='Allow camera access to continue.'
        const source=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:720}},audio:false})
        if(epoch!==id){source.getTracks().forEach(t=>t.stop());return}
        stream=source
        video.srcObject=stream
        $('stage').classList.add('selfie')
      }
      await video.play()
      if(epoch!==id)return
      $('standby').hidden=true
      $('liveMode').textContent=file?'LOCAL VIDEO':'LIVE'
      const tick=()=>{
        if(epoch!==id)return
        if(video.ended){stop();status.textContent='Video complete. Check your count.';return}
        if(video.readyState>=2&&video.currentTime!==lastTime){
          lastTime=video.currentTime
          try{const result=model.detectForVideo(video,performance.now());process(result.landmarks[0],lastTime*1000,result.worldLandmarks?.[0])}
          catch{stop();status.textContent='Tracking interrupted. Try a shorter clip.';return}
        }
        frame=requestAnimationFrame(tick)
      }
      tick()
    }catch(e){
      if(epoch===id){stop();status.textContent='Could not start. Check the camera permission or file format.'}
    }
  }
  $('live').onclick=()=>{if(running){stop();status.textContent='Stopped. Check your count.'}else start(null)}
  $('filePick').onclick=()=>$('videoFile').click()
  $('videoFile').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)start(f)}
  $('logSet').onclick=()=>{
    stop()
    openDraft({exercise:$('move').value,sets:1,reps:counter.count},'Estimated reps. Check the count and enter external weight in kg, or 0 for bodyweight.')
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&running)stop()})
  addEventListener('pagehide',stop)
  return {stop}
}
