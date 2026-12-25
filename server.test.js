import { test } from 'node:test'
import assert from 'node:assert/strict'
import { build } from './server.js'
import { once } from 'node:events'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const row={exercise:'Bench press',sets:3,reps:10,weightKg:60,day:'2026-12-25'}
function mock(url){if(url.endsWith('/embeddings'))return Response.json({data:[{embedding:[1,0]}]})
  if(url.endsWith('/speech-to-text'))return Response.json({transcript:'Test'})
  if(url.endsWith('/text-to-speech'))return Response.json({audios:['abc']})
  return Response.json({choices:[{message:{content:JSON.stringify({...row,reps:-1})}}]})
}
async function fixture(t,file=':memory:',provider=mock){
  const server=build(file,'test',provider).listen(0,'127.0.0.1')
  await once(server,'listening')
  t.after(()=>server.listening?new Promise(resolve=>server.close(resolve)):undefined)
  const origin='http://127.0.0.1:'+server.address().port
  let cookie=''
  const post=async(path,data={},host=origin,extra={})=>{
    const r=await fetch(origin+'/'+path,{method:'POST',headers:{...extra,origin:host,cookie,'x-fitrelay':'1','content-type':path==='listen'?'audio/webm':'application/json'},body:JSON.stringify(data)})
    if(r.headers.has('set-cookie'))cookie=r.headers.get('set-cookie').split(';')[0]
    return {status:r.status,...await r.json()}
  }
  return {post,server,origin}
}
const account={name:'demo',password:'fictional99'}
test('blocks unsigned, cross-origin and logged-out requests',async t=>{
  const {post,origin}=await fixture(t)
  assert.equal((await fetch(origin)).status,200)
  assert.equal((await fetch(origin+'/.env')).status,403)
  assert.equal((await post('list')).status,401)
  assert.equal((await post('register',account,'https://example.org')).status,403)
  await post('register',account)
  await post('logout')
  assert.equal((await post('list')).status,401)
  assert.equal((await post('login',{...account,password:'badpass123'})).status,401)
})
test('persists across restart, edits, isolates accounts and deletes',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'fitrelay-'))
  const file=join(dir,'test.sqlite')
  const a=await fixture(t,file)
  await a.post('register',account)
  assert.equal((await a.post('save',{...row,reps:-1})).status,400)
  await a.post('save',row)
  await new Promise(resolve=>a.server.close(resolve))
  const {post,server}=await fixture(t,file)
  await post('login',account)
  const [saved]=(await post('list')).logs
  assert.deepEqual(saved,{...row,id:1})
  await post('save',{...saved,reps:12})
  assert.equal((await post('list')).logs[0].reps,12)
  await post('register',{...account,name:'account2'})
  assert.deepEqual((await post('list')).logs,[])
  assert.equal((await post('save',saved)).status,404)
  assert.equal((await post('delete',saved)).status,404)
  await post('login',account)
  await post('delete',saved)
  assert.deepEqual((await post('list')).logs,[])
  await new Promise(resolve=>server.close(resolve))
  rmSync(file); const {rmdirSync}=await import('node:fs');rmdirSync(dir)
})
test('mock speech and partial review preserve fields without saving',async t=>{
  const {post}=await fixture(t)
  await post('register',account)
  assert.equal((await post('listen')).transcript,'Test')
  assert.equal((await post('speak',row)).audio,'abc')
  const draft=await post('parse',{text:'Bench press 60 kilo 3 sets'})
  assert.deepEqual(draft.partial,{exercise:'Bench press',sets:3,weightKg:60})
  assert.deepEqual((await post('list')).logs,[])
})
import {options,schedule,nearest} from './coach.js'
test('planner rejects unavailable equipment, duplicates and invented moves',()=>{
  const pool=options({minutes:17,focus:'Push',gear:['Bodyweight','Dumbbells']})
  const blocks=schedule(pool,17,['Bench press','Test','Push-up','Push-up'])
  assert.equal(blocks.reduce((a,x)=>a+x.minutes,0),17)
  assert.equal(blocks[0].name,'Push-up')
  assert.equal(new Set(blocks.map(b=>b.name)).size,3)
  assert.ok(blocks.every(b=>['Bodyweight','Dumbbells'].includes(b.gear)))
  assert.deepEqual(options({minutes:20,focus:'Pull',gear:['Bodyweight']}),[])
})
test('memory retrieval orders by similarity and caps at three',()=>{
  const rows=[0.3,0.2,0.9,0.5].map((n,id)=>({id,note:'test',vec:JSON.stringify([n,0])}))
  assert.deepEqual(nearest(rows,[1,0]).map(x=>x.id),[2,3,0])
})
test('memory is editable, isolated and removable',async t=>{
  const {post}=await fixture(t)
  await post('register',account)
  assert.equal((await post('memory',{note:'Dumbbells'})).status,200)
  const {id}=(await post('list')).memories[0]
  await post('memory',{id,note:'Cable'})
  await post('register',{...account,name:'test2'})
  assert.deepEqual((await post('list')).memories,[])
  await post('forget',{id})
  await post('login',account)
  assert.equal((await post('list')).memories[0].note,'Cable')
  await post('forget',{id})
  assert.deepEqual((await post('list')).memories,[])
})

import { languages,describe,comparison } from './public/languages.js'
test('each voice route propagates the selected language and draft numbers',async t=>{
  const calls=[]
  const {post,origin}=await fixture(t,':memory:',(url,opt)=>{
    calls.push(opt.body)
    return mock(url)
  })
  await post('register',account)
  assert.equal(Object.keys(languages).length,11)
  for(const code of Object.keys(languages)){
    const headers={'x-input-language':code,'x-coach-language':code}
    assert.equal((await post('listen',{},origin,headers)).status,200)
    assert.equal(calls.pop().get('language_code'),code)
    assert.equal((await post('speak',row,origin,headers)).status,200)
    const payload=JSON.parse(calls.pop())
    assert.equal(payload.target_language_code,code)
    assert.equal(payload.text,describe(row,code))
    assert.deepEqual(payload.text.match(/[0-9]+/g),['60','3','10'])
  }
  assert.equal((await post('speak',row,origin,{'x-coach-language':'xx-IN'})).status,400)
})
test('prior entry comparison avoids future dates and the edited row',()=>{
 const logs=[{...row,id:1,reps:8},{...row,id:2},{...row,id:3,day:'2026-12-28'}]
 assert.equal(comparison(logs,{...row,id:2}).delta,360)
 assert.equal(comparison(logs,{...row,reps:9}).delta,-180)
 assert.equal(comparison(logs,{...row,id:1}),null)
 assert.equal(comparison(logs,{...row,exercise:'Row'}),null)
})
test('recap retains original if translation is unavailable',async t=>{
 const {post,origin}=await fixture(t,':memory:',url=>url.endsWith('/translate')?new Response('',{status:503}):Response.json({choices:[{message:{content:JSON.stringify({summary:'Recorded three sets of bench press.'})}}]}))
 await post('register',account)
 await post('save',row)
 const r=await post('report',{},origin,{'x-coach-language':'mr-IN'})
 assert.equal(r.translationFailed,true)
 assert.equal(r.summary,r.original)
})
