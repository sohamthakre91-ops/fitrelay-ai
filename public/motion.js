// Canvas rendering uses the same palette as the document.
const rootStyle=getComputedStyle(document.documentElement)
export const palette=Object.fromEntries(
  ['background','surface','text','accent','secondary','border','type'].map(key=>[key,rootStyle.getPropertyValue('--'+key).trim()])
)
// Analyse the existing recording stream locally. Never open another microphone.
export function waveform(stream,canvas){
  if(!window.AudioContext||matchMedia('(prefers-reduced-motion: reduce)').matches)return
  let audio,frame
  function stop(){
    cancelAnimationFrame(frame)
    canvas.hidden=true
    audio?.close().catch(()=>{})
  }
  try{
    audio=new AudioContext()
    const analyser=audio.createAnalyser()
    analyser.fftSize=1024
    audio.createMediaStreamSource(stream).connect(analyser)
    const samples=new Uint8Array(analyser.fftSize),ctx=canvas.getContext('2d')
    canvas.hidden=false
    function draw(){
      analyser.getByteTimeDomainData(samples)
      ctx.clearRect(0,0,520,64)
      ctx.fillStyle=palette.accent
      for(let i=0;i<52;i++){
        let height=2
        for(let j=i*19;j<(i+1)*19;j++)height=Math.max(height,Math.abs(samples[j]-128)*1.7)
        height=Math.min(31,height)
        ctx.fillRect(i*10,32-height,6,height*2)
      }
      frame=requestAnimationFrame(draw)
    }
    draw()
    return stop
  }catch{stop()}
}

// Side-view joint coordinates in a 640 × 540 studio. Phase is 0..1.
export function illustrate(canvas,name,phase){
  const c=canvas.getContext('2d'),ink=palette.secondary,jersey=palette.accent,skin='#ae603c'
  c.setTransform(canvas.width/640,0,0,canvas.height/540,0,0)
  c.fillStyle=palette.background
  c.fillRect(0,0,640,540)
  function oval([x,y],r,color,h=r){
    c.fillStyle=color
    c.beginPath();c.ellipse(x,y,r,h,0,0,Math.PI*2);c.fill()
  }
  function bar([x,y],[u,v],r,color){
    c.strokeStyle=color;c.lineCap='round';c.lineWidth=2*r
    c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()
  }
  function weight([x,y]){
    oval([x,y],31,ink);oval([x,y],20,palette.border);oval([x,y],7,palette.accent)
  }
  const {sin,cos,sqrt}=Math
  const joint=([x,y],angle,length)=>[x+sin(angle)*length,y-cos(angle)*length]
  const mid=([x,y],[a,b],t)=>[x+(a-x)*t,y+(b-y)*t]
  let foot=[295,485],knee,hip,shoulder,head,hand,elbow
  const squat=name==='Air squat'||name==='Goblet squat'
  const curl=name==='Hammer curl'||name==='Cable curl'
  const wall=name==='Wall push-up'
  const bridge=name==='Glute bridge'
  const u=phase
  oval([320,507],225,palette.border,9)
  if(squat||curl){
    const t=squat?u:0
    knee=joint(foot,.06+.42*t,131)
    hip=joint(knee,-.1-1.39*t,137)
    shoulder=joint(hip,.06+.68*t,137)
    head=joint(shoulder,.21+.49*t,54)
    if(name==='Goblet squat'){
      elbow=joint(shoulder,2.83,86);hand=joint(elbow,.34,84)
    }else{
      elbow=joint(shoulder,curl?3.08:2.98-1.41*u,89)
      hand=joint(elbow,curl?2.9-2.58*u:2.98-1.41*u,86)
    }
  }else if(wall||name==='Push-up'){
    if(wall){
      bar([533,50],[533,500],5,palette.secondary)
      foot=[216,485];shoulder=joint(foot,.35+.23*u,398)
      head=joint(shoulder,.55,51);hand=[517,117]
    }else{
      foot=[87,478];shoulder=joint(foot,1.18+.25*u,394)
      head=joint(shoulder,1.52,54);hand=[461,489]
    }
    knee=mid(foot,shoulder,.32);hip=mid(foot,shoulder,.65)
    const dx=hand[0]-shoulder[0],dy=hand[1]-shoulder[1],len=Math.hypot(dx,dy)
    const bend=sqrt(Math.max(0,91**2-len**2/4))/len
    elbow=[shoulder[0]+dx/2-dy*bend,shoulder[1]+dy/2+dx*bend]
  }else if(bridge){
    shoulder=[180,469];head=[113,475];foot=[435,483]
    hip=joint(shoulder,1.59-.62*u,150)
    const dx=foot[0]-hip[0],dy=foot[1]-hip[1],len=Math.hypot(dx,dy)
    const bend=sqrt(Math.max(0,129**2-len**2/4))/len
    knee=[hip[0]+dx/2+dy*bend,hip[1]+dy/2-dx*bend]
    elbow=[257,488];hand=[343,490]
  }else{
    // Use a neutral equipment badge for movements without a demonstration.
    bar([140,265],[500,265],14,ink)
    for(const x of [175,465])bar([x,188],[x,342],26,jersey)
    for(const x of [122,518])bar([x,220],[x,310],18,ink)
    return false
  }
  if(name==='Cable curl')bar(hand,[622,498],3,ink)
  const offset=([x,y])=>[x+20,y]
  for(const far of [true,false]){
    const point=far?offset:p=>p
    const leg=far?palette.secondary:palette.text
    bar(point(foot),point(knee),16,leg)
    bar(point(knee),point(hip),24,leg)
    const [x,y]=point(foot)
    bar([x-8,y+7],[x+37,y+9],11,leg)
    bar([x-13,y+17],[x+43,y+18],3,jersey)
  }
  bar(hip,shoulder,31,jersey)
  bar(hip,mid(hip,shoulder,.21),31,ink)
  bar(shoulder,head,13,skin)
  oval(head,28,skin)
  const [x,y]=head
  oval([x-8,y-12],24,ink);oval([x-28,y-9],13,ink)
  oval([x+18,y],3,ink)
  bar(shoulder,elbow,14,skin);bar(elbow,hand,11,skin)
  oval(shoulder,19,jersey);oval(hand,13,skin)
  if(curl||name==='Goblet squat')weight(hand)
  return true
}
