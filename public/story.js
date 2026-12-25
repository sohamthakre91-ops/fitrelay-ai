import {recap} from './metrics.js'
export function story({$,dateKey,number,say}){
  const canvas=$('story'),c=canvas.getContext('2d')
  let data,records=[],animation,record,url,stream
  $('month').max=$('month').value=dateKey(new Date()).slice(0,7)
  function draw(t){
    const k=Math.min(3,Math.floor(t/3)),p=t/3-k
    const bg=['#c1fd4b','#142f29','#cabaff','#f7f7ef'][k]
    const ink=k===1?'#c1fd4b':'#101311'
    c.fillStyle=bg;c.fillRect(0,0,720,1280)
    c.save();c.translate(360,570);c.rotate(t*.28)
    for(let j=0;j<34;j++){
      c.strokeStyle=ink;c.globalAlpha=.22;c.lineWidth=2
      c.beginPath();c.ellipse(0,0,195+8*j,370+j*3,j*.055+t*.09,0,2*Math.PI);c.stroke()
    }
    c.restore()
    function label(text,y,size=30,italic=false){
      c.font=(italic?'italic ':'')+'900 '+size+'px Arial'
      c.textAlign='center';c.fillStyle=ink;c.fillText(text,360,y,636)
    }
    label('///  FITRELAY',98,46,true)
    label(data.month+'   /   TRAINING WRAPPED',154,24)
    const val=[data.days,number(data.volume),number(data.reps),data.top.toUpperCase()||'—'][k]
    const title=[data.days===1?'TRAINING DAY':'TRAINING DAYS','KG OF VOLUME','TOTAL REPS','MOST LOGGED'][k]
    c.fillStyle=bg;c.fillRect(0,410,720,310)
    label(title,472,36)
    label(String(val),657+Math.round(55*Math.pow(1-Math.min(1,p*4),3)),k===3?86:190,true)
    label([data.sets+' sets logged','Weight × reps × sets','Across '+data.days+(data.days===1?' training day':' training days'),data.topSets+' sets'][k],1050,38)
    for(let i=0;i<4;i++){
      c.fillStyle=ink;c.globalAlpha=.23;c.fillRect(44+i*161,1180,149,7)
      c.globalAlpha=1;c.fillRect(44+i*161,1180,149*(i<k?1:i===k?p:0),7)
    }
  }
  function stop(){
    cancelAnimationFrame(animation)
    if(record?.state==='recording'){record.onstop=null;record.stop();$('storyStatus').textContent='Export canceled.'}
    stream?.getTracks().forEach(t=>t.stop())
    $('month').disabled=$('playStory').disabled=$('exportStory').disabled=false
  }
  function resetLink(){
    if(url)URL.revokeObjectURL(url)
    url=null;$('downloadStory').hidden=true
  }
  function update(rows){
    stop();resetLink()
    records=rows
    const m=$('month').value||$('month').max
    data=recap(records,m)
    $('storySummary').textContent=data.days?data.days+(data.days===1?' training day · ':' training days · ')+data.sets+' sets · '+number(data.volume)+' kg':'No entries this month. Choose another month or log a workout.'
    $('playStory').disabled=$('exportStory').disabled=!data.days
    $('storyStatus').textContent=''
    draw(0)
  }
  function play(save){
    if(!data.days)return
    stop()
    if(save){
      resetLink()
      try{
        const mime=['video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm','video/mp4'].find(m=>MediaRecorder.isTypeSupported(m))
        if(!mime)throw Error()
        const chunks=[]
        stream=canvas.captureStream(30)
        record=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:4500000})
        record.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
        record.onstop=()=>{
          if(!chunks.length){say('Empty capture. Try Chrome or Edge.');return}
          url=URL.createObjectURL(new Blob(chunks,{type:mime}))
          const a=$('downloadStory')
          a.href=url;a.download='FitRelay-'+data.month+(mime.startsWith('video/mp4')?'.mp4':'.webm')
          a.hidden=false
          $('storyStatus').textContent='Ready. Download to review your video.'
        }
        record.start()
      }catch{stop();say('Video export needs Chrome or Edge with MediaRecorder.');return}
    }
    $('month').disabled=$('playStory').disabled=$('exportStory').disabled=true
    const start=performance.now()
    const tick=now=>{
      const t=Math.max(0,(now-start)/1000)
      draw(Math.min(11.999,t))
      $('storyStatus').textContent=(save?'Exporting':'Playing')+' · '+Math.min(12,Math.floor(t))+' / 12 s'
      if(t<12)animation=requestAnimationFrame(tick)
      else{if(save)record.stop();stop()}
    }
    animation=requestAnimationFrame(tick)
  }
  $('month').onchange=()=>update(records)
  $('playStory').onclick=()=>play(false)
  $('exportStory').onclick=()=>play(true)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
  return {update,stop}
}
