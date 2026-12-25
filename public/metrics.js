export const units={volume:'Volume · kg',sets:'Sets',reps:'Reps',days:'Training days'}
export function range(rows,{metric='volume',days=7,exercise=''},end){
  if(!Object.hasOwn(units,metric)||![7,14,30].includes(days))throw Error('Unsupported chart')
  const date=new Date(end+'T00:00:00Z')
  const buckets=new Map()
  date.setUTCDate(date.getUTCDate()-days*2+1)
  for(let j=0;j<days*2;j++){
    buckets.set(date.toISOString().slice(0,10),0)
    date.setUTCDate(date.getUTCDate()+1)
  }
  for(const row of rows){
    if(!buckets.has(row.day)||exercise&&exercise.toLowerCase()!==row.exercise.toLowerCase()) continue
    const reps=row.reps*row.sets
    buckets.set(row.day,metric==='days'?1:buckets.get(row.day)+(metric==='sets'?row.sets:metric==='reps'?reps:reps*row.weightKg))
  }
  const series=Array.from(buckets,([date,value])=>({date,value}))
  const sum=arr=>arr.reduce((a,b)=>a+b.value,0)
  const current=series.slice(days)
  return {current,total:sum(current),before:sum(series.slice(0,days)),label:units[metric],exercise,days}
}
export function recap(rows,month){
  const list=rows.filter(r=>r.day.slice(0,7)===month)
  const count=new Map()
  let volume=0,reps=0,sets=0
  for(const row of list){
    sets+=row.sets; reps+=row.sets*row.reps;volume+=row.sets*row.reps*row.weightKg
    const key=row.exercise.trim().toLowerCase()
    count.set(key,(count.get(key)||0)+row.sets)
  }
  const winner=[...count].sort((a,b)=>b[1]-a[1])[0]
  return {month,days:new Set(list.map(r=>r.day)).size,volume,reps,sets,top:winner?.[0]||'',topSets:winner?.[1]||0}
}
export function angle(a,b,c){
  const x=a.x-b.x,y=a.y-b.y,u=c.x-b.x,v=c.y-b.y
  if(Math.min(Math.hypot(x,y),Math.hypot(u,v))<8)return null
  return Math.atan2(Math.abs(x*v-y*u),x*u+y*v)*180/Math.PI
}
export class RepCounter{
  constructor(type){
    this.low=type==='Squat'?110:67
    this.high=type==='Squat'?155:148
    this.count=0
    this.reset()
  }
  reset(){this.phase='ready';this.stable=0;this.last=0}
  sample(deg,ms){
    if(!Number.isFinite(deg)){this.stable=0;if(ms-this.last>450)this.reset();return}
    if(ms-this.last>500)this.reset()
    this.last=ms
    const hit=this.phase==='lower'?deg<=this.low:deg>=this.high
    this.stable=hit?this.stable+1:0
    if(this.stable<3)return
    this.stable=0
    if(this.phase==='ready'){this.started=ms;this.phase='lower'}
    else if(this.phase==='lower')this.phase='return'
    else{
      if(ms-this.started>=500)this.count++
      this.phase='lower';this.started=ms
    }
  }
}
