import test from 'node:test';
import assert from 'node:assert/strict';
import {preview,extract} from './workout.js';

const row={exercise:'Bench press',sets:3,reps:10,weightKg:60};
test('returns a draft requiring confirmation',async()=>{
  const mock=async(url,options)=>{
    assert.equal(new URL(url).hostname,'api.sarvam.ai');
    assert.equal(JSON.parse(options.body).model,'sarvam-105b');
    return Response.json({choices:[{message:{content:JSON.stringify(row)}}]});
  };
  assert.deepEqual(await extract('Bench 60 kilo 3 sets 10 reps','test',mock),{status:'confirm',...row});
});
test('asks for missing and invalid values',()=>{
  assert.deepEqual(preview({...row,sets:0,reps:2.5,weightKg:-1}).missing,['sets','reps','weightKg']);
  assert.equal(preview(null).status,'clarify');
});
test('rejects missing input before sending',async()=>{
  await assert.rejects(extract(' ','test'),/short workout/);
});
test('reports service errors without exposing response bodies',async()=>{
  await assert.rejects(extract('bench','test',async()=>new Response('private',{status:429})),/Sarvam HTTP 429/);
});
test('flags only the omitted reps when Sarvam returns the missing sentinel',async()=>{
  const mock=async()=>Response.json({choices:[{message:{content:JSON.stringify({...row,reps:-1})}}]});
  assert.deepEqual(await extract('Bench press 60 kilo ke 3 sets','test',mock),{status:'clarify',missing:['reps']});
});
test('normalizes Indic digits before extraction',async()=>{
  await extract('६० ੩ ১০ ૫ ୪ ௨ ౯ ೮ ൭','test',async(url,options)=>{
    assert.equal(JSON.parse(options.body).messages.at(-1).content,'60 3 10 5 4 2 9 8 7')
    return Response.json({choices:[{message:{content:JSON.stringify(row)}}]})
  })
})
