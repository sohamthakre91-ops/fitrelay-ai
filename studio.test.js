import test from 'node:test'
import assert from 'node:assert/strict'
import {angle,RepCounter,recap,range} from './public/metrics.js'
import {chartIntent} from './intent.js'
const logs=[
  {day:'2026-12-18',exercise:'Row',weightKg:10,sets:2,reps:10},
  {day:'2026-12-19',exercise:'Row',weightKg:10,sets:4,reps:5},
  {day:'2026-12-25',exercise:'Row',weightKg:25,sets:3,reps:10},
  {day:'2026-12-25',exercise:'Curl',weightKg:8,sets:2,reps:6},
  {day:'2027-01-01',exercise:'Curl',weightKg:7,sets:2,reps:5}
]
test('rolling windows exclude the future and separate the previous period',()=>{
 const chart=range(logs,{metric:'volume',exercise:'row'},'2026-12-25')
 assert.equal(chart.total,950)
 assert.equal(chart.before,200)
 assert.equal(chart.current.length,7)
 assert.equal(range(logs,{metric:'days'},'2026-12-25').total,2)
 assert.equal(range(logs,{metric:'reps'},'2026-12-25').total,62)
 assert.equal(range(logs,{metric:'sets'},'2026-12-25').total,9)
})
test('monthly reel groups same-day entries and excludes other months',()=>{
 assert.deepEqual(recap(logs,'2026-12'),{month:'2026-12',days:3,sets:11,reps:82,volume:1246,top:'row',topSets:9})
 assert.equal(recap(logs,'2025-12').days,0)
})
test('joint angles are invariant to mirroring and reject short segments',()=>{
 const b={x:0,y:0},c={x:0,y:80}
 assert.equal(angle({x:80,y:0},b,c),90)
 assert.equal(angle({x:-80,y:0},b,c),90)
 assert.equal(angle(b,b,c),null)
})
for(const mode of ['Squat','Biceps curl'])test(mode+' requires a complete motion and rejects jitter and lost tracking',()=>{
 const counter=new RepCounter(mode)
 let ms=0
 const feed=(a,n=4)=>{for(let i=0;i<n;i++)counter.sample(a,ms+=100)}
 feed(50);feed(165);feed(50,1);feed(168)
 assert.equal(counter.count,0)
 feed(50);feed(null,7);feed(168)
 assert.equal(counter.count,0)
 feed(50);feed(168);feed(170)
 assert.equal(counter.count,1)
 feed(50);feed(170)
 assert.equal(counter.count,2)
})
test('analytics intent must be an allowed window, metric and known exercise',async()=>{
 const query=v=>chartIntent('question',['Row'],async()=>({choices:[{message:{content:JSON.stringify(v)}}]}),msg=>{throw Error(msg)})
 assert.deepEqual(await query({days:14,metric:'sets',exercise:'row'}),{days:14,metric:'sets',exercise:'Row'})
 await assert.rejects(query({days:7,metric:'sets',exercise:'unlisted'}))
 await assert.rejects(query({days:99,metric:'other',exercise:'*'}))
})
import {CurlTracker,armReading,depthAngle} from './public/curls.js'
function session(choice='auto',dt=70){
 const tracker=new CurlTracker()
 let ms=0
 const feed=(left,right,n=4)=>{
  for(let j=0;j<n;j++){
   tracker.update([left,right].map(deg=>deg==null?null:{deg,source:'3D'}),ms,choice)
   ms+=dt
  }
 }
 return {feed,tracker}
}
test('auto follows the moving right arm even when left was visible first',()=>{
 const {feed,tracker}=session()
 feed(170,null);feed(170,150)
 for(let i=0;i<10;i++){feed(170,75);feed(170,142)}
 assert.equal(tracker.count,10)
})
test('alternating curls count individually and synchronized arms count once',()=>{
 const {feed,tracker}=session()
 feed(165,165);feed(70,165);feed(165,165);feed(165,72);feed(165,165)
 assert.equal(tracker.count,2)
 feed(70,70);feed(165,165)
 assert.equal(tracker.count,3)
})
test('manual side excludes the opposite arm',()=>{
 const {feed,tracker}=session('0')
 feed(165,165);feed(165,70);feed(165,165)
 assert.equal(tracker.count,0)
 feed(70,165);feed(165,165)
 assert.equal(tracker.count,1)
})
test('no phantom rep from short flicker, incomplete movement or a tracking gap',()=>{
 const {feed,tracker}=session()
 feed(155,null);feed(50,null,1);feed(155,null)
 feed(100,null);feed(155,null)
 feed(60,null);feed(null,null,11);feed(155,null)
 assert.equal(tracker.count,0)
})
test('two frames per endpoint can count on low FPS cameras',()=>{
 const {feed,tracker}=session('auto',155)
 feed(143,null,2);feed(80,null,2);feed(140,null,2)
 assert.equal(tracker.count,1)
})
test('world depth detects bend even when projected limb is straight',()=>{
 const p=[],w=[]
 for(const [i,y,z] of [[11,.26,.20],[13,0,0],[15,-.1,.26]]){
  p[i]={x:0,y:y*200,v:.9}
  w[i]={x:0,y,z}
 }
 const angle3=armReading(p,w,0)
 assert.ok(angle3.deg<88)
 assert.equal(armReading(p,[],0).deg,180)
 assert.equal(depthAngle(null,w[13],w[15]),null)
 p[15].v=.2
 assert.equal(armReading(p,w,0),null)
})

import {habits,returnSession} from './public/metrics.js'
const dates=(...days)=>days.map(day=>({day,sets:1}))
test('streak counts distinct training days, preserves the open week and stops at a missed week',()=>{
  const last=dates('2026-12-21','2026-12-22','2026-12-27')
  const current=dates('2026-12-28','2026-12-28','2026-12-30')
  assert.equal(habits([...last,...current],'2027-01-03').streak,1)
  assert.equal(habits([...last,...current,...dates('2027-01-01')],'2027-01-01').streak,2)
  assert.equal(habits([...last,...current],'2027-01-04').streak,0)
  assert.equal(habits([...last,...current],'2026-12-28').streak,1)
})
test('seven calendar days triggers a return session only after a prior workout',()=>{
  assert.equal(habits([],'2026-12-30').returning,false)
  assert.equal(habits(dates('2026-12-24'),'2026-12-30').returning,false)
  assert.equal(habits(dates('2026-12-23','2027-01-01'),'2026-12-30').returning,true)
  assert.equal(returnSession().reduce((m,b)=>m+b.minutes,0),10)
  assert.ok(returnSession().every(b=>b.sets===1))
})
test('two sets uses saved entries for today only and reflects deletion',()=>{
  const rows=dates('2026-12-24','2026-12-25','2026-12-25','2026-12-26')
  assert.equal(habits(rows,'2026-12-25').setsToday,2)
  assert.equal(habits(rows.slice(0,2),'2026-12-25').setsToday,1)
  assert.equal(habits([],'2026-12-25').setsToday,0)
})
