import {angle} from './metrics.js'

// Camera coordinates alone can hide a forearm pointing toward the lens.
// Use MediaPipe's estimated world joints where the arm segments are reliable.
export function depthAngle(a,b,c){
  if(!a||!b||!c)return null
  const delta=p=>[p.x-b.x,p.y-b.y,p.z-b.z]
  const u=delta(a),v=delta(c),l=Math.hypot(...u),r=Math.hypot(...v)
  if(![l,r].every(n=>Number.isFinite(n)&&n>.06&&n<.75)||Math.max(l/r,r/l)>2.5)return null
  const dot=u.reduce((acc,n,i)=>acc+n*v[i],0)/(l*r)
  return Math.acos(Math.max(-1,Math.min(1,dot)))*180/Math.PI
}
export function armReading(pts,world,side){
  const ids=[11+side,13+side,15+side]
  if(!ids.every(k=>pts[k]?.v>=.45))return null
  const depth=depthAngle(...ids.map(k=>world?.[k]))
  const deg=depth??angle(...ids.map(k=>pts[k]))
  return Number.isFinite(deg)?{deg,source:depth==null?'2D':'3D'}:null
}

class ArmCycle {
  constructor(){this.reset()}
  reset(){
    this.phase='ready'
    this.last=-Infinity
    this.first=null
    this.source=null
    this.bentAt=null
    this.peak=0
  }
  update(reading,ms){
    if(ms-this.last>600)this.reset()
    if(!reading){this.first=null;return null}
    if(this.source&&this.source!==reading.source)this.reset()
    this.source=reading.source
    this.last=ms
    const deg=reading.deg
    if(this.phase==='bend')this.peak=Math.max(this.peak,deg)
    const hit=this.phase==='ready'?deg>=135:
      this.phase==='bend'?deg<=88&&this.peak-deg>=55:
      deg>=Math.max(129,Math.min(145,this.peak-16))
    if(!hit){this.first=null;return null}
    if(this.first===null){this.first=ms;return null}
    if(ms-this.first<40)return null
    const since=this.first
    this.first=null
    if(this.phase==='ready'){
      this.phase='bend';this.peak=deg;this.start=since
    }else if(this.phase==='bend'){
      this.phase='return';this.bentAt=since
    }else{
      const event=ms-this.start>=430&&ms-this.bentAt>=120?{bent:this.bentAt,end:ms}:null
      this.phase='bend';this.start=since;this.peak=deg
      return event
    }
    return null
  }
}
export class CurlTracker {
  constructor(){
    this.arms=[new ArmCycle(),new ArmCycle()]
    this.count=0
    this.prev=null
    this.highlight=null
    this.flashUntil=-1
  }
  update(readings,ms,choice='auto'){
    const reports=[]
    for(let i=0;i<2;i++){
      const arm=this.arms[i]
      if(choice!=='auto'&&Number(choice)!==i){arm.reset();continue}
      const reading=readings[i],name=i===0?'L':'R'
      const event=arm.update(reading,ms)
      if(event){
        const paired=this.prev&&this.prev.side!==i&&Math.abs(event.bent-this.prev.bent)<350&&event.end-this.prev.end<550
        if(!paired){this.count++;this.flashUntil=ms+470}
        this.prev=paired?null:{...event,side:i}
        this.highlight=i
      }
      if(!reading){reports.push(name+' · out of view');continue}
      if(arm.phase==='return')this.highlight=i
      const cue={ready:'start extended',bend:'curl up',return:'lower to finish'}[arm.phase]
      reports.push(name+' '+Math.round(reading.deg)+'° · '+cue)
    }
    return reports.join('   /   ')
  }
}
