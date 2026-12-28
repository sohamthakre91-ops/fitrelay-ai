import {randomUUID} from 'node:crypto'
export function weekSummary(db,owner,today){
  const start=new Date(today)
  start.setUTCDate(start.getUTCDate()-(start.getUTCDay()+6)%7)
  const monday=start.toISOString().slice(0,10)
  const totals=db.prepare(`SELECT count(DISTINCT day) AS days, coalesce(sum(sets),0) AS sets,
    round(coalesce(sum(sets*reps*weightKg),0),1) AS volumeKg FROM logs WHERE owner=? AND day BETWEEN ? AND ?`).get(owner,monday,today)
  return {monday,today,...totals}
}

export async function weeklyReport(summary,agentId,key,request){
  const base='https://chat.sarvamclaw.sarvam.ai'
  const signal=AbortSignal.timeout(50000)
  async function post(path,payload){
    const r=await request(base+path,{method:'POST',signal,redirect:'error',
      headers:{Authorization:'Bearer '+key,'X-Panja-Origin':'managed_agents','Content-Type':'application/json','Idempotency-Key':randomUUID()},
      body:JSON.stringify(payload)})
    if(!r.ok)throw Error('Weekly summary unavailable')
    return r
  }
  const {id}=await (await post('/v1/conversations',{agentId})).json()
  if(!id||typeof id!=='string')throw Error('No conversation')
  const response=await post('/v1/responses',{id,agentId,message:{id:randomUUID(),role:'user',
    parts:[{type:'text',text:JSON.stringify(summary)}]}})
  let answer='',done=false
  for(const line of (await response.text()).split(/\r?\n/)){
    if(!line.startsWith('data:'))continue
    const data=line.slice(5).trim()
    if(data==='[DONE]'){done=true;break}
    const event=JSON.parse(data)
    if(event.type==='error'||event.type==='abort')throw Error('Agent unavailable')
    if(event.type==='text-delta'&&typeof event.delta==='string')answer+=event.delta
    if(event.type==='finish')done=true
  }
  if(!done||!answer.trim()||answer.length>1200)throw Error('No complete reply')
  return answer.trim()
}
