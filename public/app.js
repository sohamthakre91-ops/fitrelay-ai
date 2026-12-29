import {setupTalk} from './talk.js'
import {tutorials} from './tutorials.js'
import {setupJournal} from './journal.js'
import {setupScan} from './scan.js'
import {habits,returnSession} from './metrics.js'
import {waveform,illustrate} from './motion.js'
import {needsCare,warning} from './readiness.js'
import {sessionPlayer} from './session.js'
import {startStudio,intro} from './studio.js'
import {languages,describe,comparison} from './languages.js'
const $=id=>document.getElementById(id)
let lang='en-IN',spoken='auto',words=languages[lang]
let registering=true,logs=[],active=null,hasKey=false,timer,rec,stopTimer,audio
const dateKey=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
const number=n=>n.toLocaleString('en-IN',{maximumFractionDigits:2})
function say(msg){
  if($('editor').open){$('draftInfo').textContent=msg;return}
  clearTimeout(timer)
  $('message').textContent=msg
  $('message').hidden=false
  timer=setTimeout(()=>$('message').hidden=true,4500)
}
async function api(path,data={}){
  const blob=data instanceof Blob
  const r=await fetch('/'+path,{method:'POST',headers:{'X-FitRelay':'1','X-Coach-Language':lang,'X-Input-Language':spoken,'Content-Type':blob?data.type:'application/json'},body:blob?data:JSON.stringify(data)})
  const json=await r.json()
  if(!r.ok){
    if(r.status===401&&path!=='login'){
      if(!$('app').hidden){location.reload();throw Error('Sign in again')}
      $('editor').close()
      $('auth').hidden=false
      $('account').hidden=$('app').hidden=true
      mode(false)
    }
    throw Error(json.error)
  }
  return json
}
function mode(create){
  registering=create
  $('authTitle').textContent=create?'Create your profile':'Welcome back'
  $('password').autocomplete=create?'new-password':'current-password'
  $('enter').textContent=create?'Create account →':'Sign in →'
  $('switch').textContent=create?'Already registered? Sign in':'New here? Create a profile'
}
$('switch').onclick=()=>{$('authError').textContent='';mode(!registering)}
$('loginForm').onsubmit=async e=>{
  e.preventDefault()
  $('authError').textContent=''
  $('enter').disabled=$('switch').disabled=true
  $('enter').textContent=registering?'Creating profile…':'Signing in…'
  try{
    await api(registering?'register':'login',{name:$('name').value.trim(),password:$('password').value})
    $('password').value=''
    await refresh()
    view("home")
  }catch(err){$('authError').textContent=err.message+' Check your details and retry.'}finally{$('enter').disabled=$('switch').disabled=false;mode(registering)}
}
$('logout').onclick=async()=>{try{await api('logout');location.reload()}catch(err){say(err.message)}}
async function refresh(initial=false){
  const state=await api(initial?'bootstrap':'list')
  if(state.guest){intro($,mode);return}
  logs=state.logs
  hasKey=state.voice
  $('auth').hidden=true
  $('app').hidden=$('account').hidden=false
  const saved=localStorage.getItem('fitrelay.lang.'+state.name)?.split('|')||[]
  lang=Object.hasOwn(languages,saved[0])?saved[0]:'en-IN'
  spoken=Object.hasOwn(languages,saved[1])?saved[1]:'auto'
  words=languages[lang]
  $('talkOpen').hidden=!state.liveCoach
  showWeek(state.week,state.weeklyEnabled)
  renderJournal(state.journal,hasKey)
  resetTutorial()
  $('user').textContent=state.name
  $('date').textContent=new Date().toLocaleDateString('en-IN',{weekday:'long',day:'numeric',month:'long'}).toUpperCase()
  $('notice').textContent=hasKey?'Sarvam processes voice, text and exercise names. 25 s max.':'Voice is unavailable. Use Manual entry to log a set.'
  $('text').disabled=$('parse').disabled=$('mic').disabled=!hasKey
  $('typeSet').textContent=hasKey?($('typing').hidden?'Type':'Close'):'Manual'
  $('feelMic').disabled=$('suggest').disabled=!hasKey
  $('speak').hidden=!hasKey
  for(const id of ['remember','recap','generate'])$(id).hidden=!hasKey
  if(!hasKey)$('feelStatus').textContent='Choose your pace manually.'
  const today=new Date(), start=new Date(today)
  start.setDate(today.getDate()-(today.getDay()+6)%7)
  const days=[]
  $('week').replaceChildren()
  for(let i=0;i<7;i++){
    const d=new Date(start)
    d.setDate(start.getDate()+i)
    const k=dateKey(d)
    days.push(k)
    const el=document.createElement('div')
    el.textContent=['Mo','Tu','We','Th','Fr','Sa','Su'][i]
    el.title=k
    if(logs.some(l=>l.day===k))el.classList.add('done')
    if(k===dateKey(today))el.classList.add('today')
    $('week').append(el)
  }
  const habit=habits(logs,dateKey(today))
  $('streak').textContent=habit.streak+' week'+(habit.streak===1?'':'s')+' in a row'
  $('twoProgress').textContent=habit.setsToday>=2?'2/2 done today':habit.setsToday+'/2 saved today'
  $('returnCard').hidden=!habit.returning
  const rows=logs.filter(l=>days.includes(l.day))
  $('days').textContent=new Set(rows.map(l=>l.day)).size
  $('sets').textContent=number(rows.reduce((n,l)=>n+l.sets,0))
  $('reps').textContent=number(rows.reduce((n,l)=>n+l.sets*l.reps,0))
  $('volume').textContent=number(rows.reduce((n,l)=>n+l.sets*l.reps*l.weightKg,0))
  historyList()
  extras(state)
  applyLabels()
  studio.refresh(logs,hasKey)
}
function historyList(){
  const list=$('list')
  list.replaceChildren()
  for(const l of logs.filter(x=>x.exercise.toLowerCase().includes($('search').value.toLowerCase().trim()))){
    const row=document.createElement('div')
    row.className='log'
    const left=document.createElement('div'),title=document.createElement('strong'),date=document.createElement('time'),values=document.createElement('span'),edit=document.createElement('button')
    title.textContent=l.exercise
    date.textContent=l.day
    values.textContent=l.weightKg+' kg · '+l.sets+' sets × '+l.reps+' reps'
    edit.textContent=words.edit
    edit.onclick=()=>openDraft(l)
    left.append(title,date)
    row.append(left,values,edit)
    list.append(row)
  }
  if(!list.childElementCount){
    const empty=document.createElement('div')
    empty.className='empty'
    empty.textContent=logs.length?'No matching exercises.':'Your first confirmed exercise will appear here.'
    list.append(empty)
  }
}
$('search').oninput=historyList
function openDraft(l={},hint=''){
  $('savedSlot').textContent=''
  active=l.id??null
  $('save').textContent=lang==='en-IN'?(active?'Save changes':'Save workout'):words.save
  $('draftTitle').textContent=active?'Edit workout':'Check workout'
  $('remove').hidden=!active
  $('exercise').value=l.exercise??''
  $('day').max=dateKey(new Date())
  $('day').value=l.day||$('day').max
  $('setInput').value=l.sets??''
  $('repInput').value=l.reps??''
  $('weightKg').value=l.weightKg??''
  $('draftInfo').textContent=hint||'One exercise per entry.'
  updateComparison()
  $('editor').showModal()
}
const draft=()=>({id:active,day:$('day').value,exercise:$('exercise').value.trim(),sets:$('setInput').valueAsNumber,reps:$('repInput').valueAsNumber,weightKg:$('weightKg').valueAsNumber})
let savedTimer
function setTyping(open){
  $('typing').hidden=!open
  $('typeSet').setAttribute('aria-expanded',String(open))
  $('typeSet').textContent=hasKey?(open?'Close':'Type'):'Manual'
  if(open){
    $('savedSlot').textContent=''
    $('text').focus({preventScroll:true})
    $('typing').scrollIntoView({block:'nearest'})
  }
}
$('typeSet').onclick=()=>hasKey?setTyping($('typing').hidden):openDraft()
$('add').onclick=()=>openDraft()
$('twoSets').onclick=()=>{
  if(blocked())return say($('paceBanner').textContent)
  openDraft({sets:2},'Enter only what you finished. Progress changes after you confirm and save.')
}
$('returnStart').onclick=()=>{
  if(blocked())return say($('paceBanner').textContent)
  player.open(returnSession())
}
$('close').onclick=()=>$('editor').close()
$('editor').onclose=()=>audio?.pause()
async function commitLocal(remove){
  $('save').disabled=$('remove').disabled=true
  $('draftInfo').textContent=remove?'Removing entry…':'Saving workout…'
  try{
    const saved=draft()
    await api(remove?'delete':'save',saved)
    if(!remove)player.saved(saved)
    $('editor').close()
    if(!active)$('text').value=''
    $('search').value=''
    await refresh()
    if(!remove&&!$('home').hidden){
      setTyping(false)
      $('home').scrollTop=0
      window.scrollTo(0,0)
      $('savedSlot').textContent='Saved \u2713'
      clearTimeout(savedTimer)
      savedTimer=setTimeout(()=>$('savedSlot').textContent='',4000)
    }else say(remove?'Entry removed':'Saved \u2713')
  }catch(err){say(err.message)}finally{$('save').disabled=$('remove').disabled=false}
}
$('entry').onsubmit=e=>{e.preventDefault();commitLocal(false)}
$('remove').onclick=()=>{if(confirm('Delete this entry permanently?'))commitLocal(true)}
$('speak').onclick=async()=>{
  if(!$('entry').reportValidity())return
  $('speak').disabled=true
  try{
    audio?.pause()
    const r=await api('speak',draft())
    if($('editor').open){audio=new Audio('data:audio/wav;base64,'+r.audio);await audio.play()}
  }catch(err){say(err.message)}finally{$('speak').disabled=false}
}
function busy(state){
  for(const k of ['typeSet','parse','text','mic','feelMic','feeling','suggest','clearFeel','add','logout','chooseLanguage','voiceSettings','sample'])$(k).disabled=state
}
$('parse').onclick=async()=>{
  if(!$('text').value.trim())return say('Type or record one exercise first.')
  busy(true)
  $('parse').textContent='Reading…'
  try{
    const r=await api('parse',{text:$('text').value})
    openDraft(r.partial||r,r.missing?'Please check '+r.missing.join(', '):'Check all values before saving.')
  }catch(err){say(err.message)}finally{busy(false);$('parse').textContent=(lang==='en-IN'?'Check workout':words.review)+' →'}
}
$('mic').onclick=()=>{setTyping(false);$('savedSlot').textContent='';record(false)}
$('feelMic').onclick=()=>record(true)
async function record(checkIn){
  const button=checkIn?$('feelMic'):$('mic')
  const label=checkIn?button:$('micLabel')
  if(rec?.state==='recording'){rec.stop();return}
  let stream,stopWave
  busy(true)
  try{
    stream=await navigator.mediaDevices.getUserMedia({audio:true})
    const chunks=[]
    rec=new MediaRecorder(stream,{mimeType:MediaRecorder.isTypeSupported('audio/webm')?'audio/webm':'audio/mp4'})
    rec.ondataavailable=e=>chunks.push(e.data)
    rec.onstop=async()=>{
      stopWave?.()
      clearTimeout(stopTimer)
      stream.getTracks().forEach(t=>t.stop())
      button.disabled=true
      label.textContent='Transcribing…'
      try{
        const r=await api('listen',new Blob(chunks,{type:rec.mimeType}))
        if(checkIn){
          $('feeling').value=r.transcript
          editFeeling()
          return
        }
        $('text').value=r.transcript
        $('micLabel').textContent='Understanding…'
        const result=await api('route',{text:r.transcript})
        if(result.action==='draft'){
          openDraft(result.draft,'Check the transcript: '+r.transcript)
        }else if(result.action==='history'){
          studio.showHistory(r.transcript,result.filters)
        }else if(result.action==='plan'){
          const {minutes,focus,gear}=result.plan
          if($('generate').disabled)return say('Finish the current plan first.')
          view('plan')
          resetPlan()
          if(minutes)$('minutes').value=String(minutes)
          if(focus!=='Current')$('focus').value=focus
          if(gear.length)for(const input of document.querySelectorAll('#gear input'))input.checked=gear.includes(input.value)
          $('generate').click()
        }
      }catch(err){say(err.message)}finally{busy(false);label.textContent=checkIn?'Speak':lang==='en-IN'?'Bolo, set log karo':words.record}
    }
    rec.start()
    stopWave=waveform(stream,$(checkIn?'feelWave':'logWave'))
    button.disabled=false
    label.textContent=words.stop
    stopTimer=setTimeout(()=>{if(rec.state==='recording')rec.stop()},25000)
  }catch{
    stream?.getTracks().forEach(t=>t.stop())
    busy(false)
    say('Microphone unavailable. Allow access in Chrome or type instead.')
  }
}
refresh(true).catch(err=>{
  $('auth').hidden=false
  intro($,mode)
  if(err.message!=='Sign in again')say(err.message)
}).finally(()=>{$('boot').hidden=true})
const icons={
 more:'M4 12h1m6 0h1m6 0h1',
 playBook:'M6 4l13 8-13 8Z',
 home:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 spark:'M10 3Q11 12 20 13Q11 14 10 23Q9 14 1 13Q9 12 10 3ZM19 1v7M15.5 4.5h7',
 book:'M5 3h15v18H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM8 3v18M11 8h6M11 12h4',
 brain:'M12 5C9 0 5 3 5 7C1 8 1 15 5 16C4 21 10 23 12 19C14 23 20 21 19 16C23 15 23 8 19 7C19 3 15 0 12 5V19M5 7L8 9M19 7L16 9M5 16L8 14M19 16L16 14',
 exit:'M10 3H4v18h6M9 12h12m-5-5 5 5-5 5',
 timer:'M10 2h4M18 6l2-2M12 9v5l3 1M21 13a9 9 0 1 1-18 0 9 9 0 1 1 18 0',
 arrow:'M3 12h18m-7-7 7 7-7 7',
 flag:'M5 22V3q4-2 8 0t8 0v10q-4 2-8 0t-8 0',
 weight:'M2 10v4m3-8v12m3-10v8m0-4h8m0-4v8m3-10v12m3-8v4',
 stack:'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
 pulse:'M1 12h5l4-10 4 20 4-10h5',
 mic:'M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0zM5 11a7 7 0 0 0 14 0M12 18v4'
}
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[el.dataset.icon]+'"/></svg>')
let noteId=null,restInterval,planText='',reportText='',revision=0
function view(id){
  if(rec?.state==='recording'||$('mic').disabled===false&&$('text').disabled===true){say('Stop your recording first.');return}
  resetTutorial()
  syncBookHeader(id)
  studio.visit(id)
  audio?.pause()
  document.querySelectorAll('.view').forEach(v=>v.hidden=v.id!==id)
  const parent={plan:'coach',memory:'coach',studio:'more'}[id]||id
  document.querySelectorAll('[data-view]').forEach(b=>{
    b.classList.toggle('selected',b.dataset.view===(b.closest('nav')?parent:id))
    if(b.dataset.view===id)$('pageTitle').textContent=b.textContent
  })
  $(id).scrollTop=0
  window.scrollTo(0,0)
}
document.querySelectorAll('[data-go],[data-view]').forEach(b=>b.onclick=()=>view(b.dataset.go||b.dataset.view))
$('mobileExit').onclick=()=>$('logout').click()
$('timer').onclick=()=>{
  if(restInterval){clearInterval(restInterval);restInterval=null;$('clock').textContent=words.timer;return}
  const end=Date.now()+90000
  const tick=()=>{
    const left=Math.max(0,Math.ceil((end-Date.now())/1000))
    $('clock').textContent=Math.floor(left/60)+':'+String(left%60).padStart(2,'0')+' · Stop'
    if(!left){$('timer').click();say('90 seconds complete')}
  }
  tick();restInterval=setInterval(tick,300)
}
function el(parent,tag,text,cls){
  const n=document.createElement(tag)
  if(cls)n.className=cls
  n.textContent=text
  parent.append(n)
  return n
}
function action(parent,label,fn){
  const btn=el(parent,'button',label,'link')
  btn.onclick=fn
  return btn
}
function resetPlan(){
  revision++
  $('planSummary').hidden=true
  updateBookPlan()
  $('beginSession').hidden=true
  $('listenPlan').hidden=true
  $('outline').className='empty'
  $('outline').textContent='Choose Build without AI for a session based on your settings.'
}
function extras(state){
  $('arc').setAttribute('stroke-dasharray',Math.min(100,Number($('days').textContent)*100/3)+' 100')
  $('engine').textContent=hasKey?'Sarvam AI':'Manual mode'
  $('connection').textContent=hasKey?'SARVAM AI ENABLED':'OFFLINE LOGGING'
  $('arc').style.visibility=logs.length&&Number($('days').textContent)?'visible':'hidden'
  const last=logs[0]
  $('lastName').textContent=last?.exercise||'No lifts yet'
  $('lastDetails').textContent=last?number(last.weightKg)+' kg · '+last.sets+' × '+last.reps:'Log a set to get started.'
  $('recent').replaceChildren()
  for(const l of logs.slice(0,3)){
    const line=el($('recent'),'div','','ledgerRow')
    const lift=action(line,'',()=>openDraft(l))
    el(lift,'strong',l.exercise)
    const date=el(lift,'time',new Date(l.day+'T12:00:00').toLocaleDateString(locale(),{day:'numeric',month:'short'}))
    date.dateTime=l.day
    const weight=el(line,'strong',number(l.weightKg))
    el(weight,'small',' kg')
    const count=el(line,'strong',number(l.sets))
    el(count,'small',' × ')
    count.append(number(l.reps))
    const repeat=action(line,'↻',()=>openDraft({...l,id:null,day:dateKey(new Date())}))
    repeat.title=words.repeat+' '+l.exercise
    repeat.setAttribute('aria-label',repeat.title)
  }
  if(!logs.length)el($('recent'),'div','Save a workout to see it here.','empty')
  $('notes').replaceChildren()
  for(const n of state.memories){
    const line=el($('notes'),'div','','record')
    el(line,'div',n.note)
    action(line,words.edit,()=>{
      noteId=n.id
      $('note').value=n.note
      $('remember').textContent='Update preference'
      $('cancelNote').hidden=false
      $('note').focus()
    })
    const del=action(line,words.forget,()=>task(del,async()=>{
      if(!confirm('Forget this preference?'))return
      await api('forget',{id:n.id})
      if(noteId===n.id)clearNote()
      resetPlan()
      await refresh()
    }))
  }
  if(!state.memories.length)el($('notes'),'div','Save one training preference to personalize your next session.','empty')
  const graph=$('chart')
  graph.replaceChildren()
  const weeks=Array.from({length:6},(_,i)=>{
    const d=new Date()
    d.setDate(d.getDate()-(d.getDay()+6)%7-7*(5-i))
    const start=dateKey(d),label=d.toLocaleDateString('en-GB',{day:'numeric',month:'short'})
    d.setDate(d.getDate()+7)
    const end=dateKey(d)
    return {label,total:logs.filter(l=>l.day>=start&&l.day<end).reduce((a,l)=>a+l.weightKg*l.reps*l.sets,0)}
  })
  const peak=Math.max(1,...weeks.map(w=>w.total))
  if(!weeks.some(w=>w.total)){
    el(graph,'p','Log a set with weight, reps and sets to see your weekly volume here. Bodyweight exercises still appear in your history.','empty')
  }else for(const w of weeks){
    const col=el(graph,'div','','column')
    el(col,'span',number(w.total))
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
    svg.setAttribute('width','100%');svg.setAttribute('height','112')
    const bar=document.createElementNS(svg.namespaceURI,'rect')
    const height=3+109*w.total/peak
    for(const [key,val] of Object.entries({width:'100%',height,y:112-height,rx:4,fill:w.total?'var(--accent)':'var(--border)'}))bar.setAttribute(key,val)
    svg.append(bar);col.append(svg)
    el(col,'span',w.label)
  }
  $('analysis').textContent=hasKey?'Ask Sarvam about your last 20 entries or view the local totals.':'Use Local recap to total your last 20 entries.'
  $('listenReport').hidden=true
}
async function task(button,fn){
  if(button.disabled)return
  if(!hasKey&&button.id&&!button.id.startsWith('local'))return say('Voice is unavailable. Use the on-screen controls.')
  button.disabled=true
  const label=button.textContent
  const paired={localPlan:'generate',localNote:'remember',localReport:'recap'}
  const partner=$(paired[button.id]||Object.keys(paired).find(k=>paired[k]===button.id))
  if(partner)partner.disabled=true
  const progress={localPlan:'Building session…',localNote:'Saving…',localReport:'Counting sets…',generate:'Building session…',remember:'Saving preference…',recap:'Reading workouts…',listenPlan:'Preparing audio…',listenReport:'Preparing audio…'}
  button.textContent=progress[button.id]||'Working…'
  button.setAttribute('aria-busy','true')
  const feedback=button.id&&document.getElementById(button.id+'Status')
  if(feedback)feedback.textContent=''
  try{
    await fn()
  }catch(e){
    if(feedback)feedback.textContent=e.message+(button.id==='generate'?' Choose Build without AI.':' Choose Save without AI.')
    else say(e.message)
  }finally{
    if(partner)partner.disabled=false
    button.removeAttribute('aria-busy')
    button.disabled=false
    button.textContent=label
  }
}
function clearNote(){
  noteId=null;$('note').value='';$('cancelNote').hidden=true;$('remember').textContent='Save preference'
}
$('cancelNote').onclick=clearNote
for(const id of ['remember','localNote'])$(id).onclick=async()=>{
  await task($(id),async()=>{
    await api('memory',{id:noteId,note:$('note').value,manual:id==='localNote'})
    $('rememberStatus').textContent=''
    clearNote();resetPlan();await refresh();say('Preference saved')
  })
  if(!noteId)$('remember').textContent='Save preference'
}
$('plan').onchange=resetPlan
for(const id of ['generate','localPlan'])$(id).onclick=()=>task($(id),async()=>{
  if(blocked())return say($('paceBanner').textContent)
  const gear=[...document.querySelectorAll('#gear input:checked')].map(c=>c.value)
  if(!gear.length)return say('Choose at least one equipment option.')
  resetPlan()
  const current=revision
  $('generateStatus').textContent=''
  const result=await api('plan',{manual:id==='localPlan',gear,readiness:pace,focus:$('focus').value,minutes:Number($('minutes').value),useMemory:$('useMemory').checked})
  if(current!==revision)return
  const box=$('outline')
  box.className=''
  box.replaceChildren()
  const summary=$('planSummary')
  summary.hidden=false
  summary.textContent=(pace==='light'?'Light session':'Your session')+' · '+result.blocks.reduce((sum,b)=>sum+b.minutes,0)+' '+words.minutes
  const card=el(box,'section','','planEvidence')
  el(card,'h3','Why this plan?')
  el(card,'p',result.why)
  showOriginal(card,result)
  el(card,'small','Saved preferences')
  if(!result.notes.length)el(card,'p',$('useMemory').checked?'No preference cited.':'Preferences turned off.')
  for(const note of result.notes)el(card,'p',note)
  el(card,'small','Past workout')
  const w=result.workout
  el(card,'p',w?w.day+' · '+w.exercise+' · '+w.sets+' × '+w.reps+' at '+number(w.weightKg)+' kg':'No previous workout cited.')
  for(const block of result.blocks){
    const line=el(box,'div','','record')
    const thumb=el(line,'canvas','')
    thumb.width=320
    thumb.height=270
    thumb.setAttribute('aria-hidden','true')
    illustrate(thumb,block.name,0.8)
    el(line,'strong',block.name+' · '+block.minutes+' '+words.minutes)
    el(line,'p',block.gear+(block.sets?' / 1 suggested set':''))
    action(line,'Log exercise →',()=>openDraft({exercise:block.name},'Enter what you completed, including reps and weight.'))
  }
  box.append(card)
  el(box,'p','Time blocks include breaks. Adjust as needed.')
  planText=result.blocks.map(b=>b.name+', '+b.minutes+' '+words.minutes+(b.sets?', one set.':'.')).join(' ')
  $('beginSession').onclick=()=>player.open(result.blocks)
  updateBookPlan(result.blocks)
  $('beginSession').hidden=false
  if(!$('plan').hidden&&matchMedia('(max-width:800px)').matches)$('beginSession').closest('article').scrollIntoView({block:'start'})
  $('listenPlan').hidden=!hasKey
})
for(const id of ['recap','localReport'])$(id).onclick=()=>task($(id),async()=>{
  if(!logs.length)return say('Save a workout first.')
  const result=await api('report',{manual:id==='localReport'})
  reportText=result.summary
  $('analysis').textContent=reportText+' · Based on '+result.count+' entries'
  showOriginal($('analysis'),result)
  $('listenReport').hidden=!hasKey||!!result.translationFailed
})
function readOut(button,readout){
  return task(button,async()=>{
    audio?.pause()
    const r=await api('speak',{readout})
    audio=new Audio('data:audio/wav;base64,'+r.audio)
    await audio.play()
  })
}
$('listenPlan').onclick=()=>readOut($('listenPlan'),planText)
$('listenReport').onclick=()=>readOut($('listenReport'),reportText)
const englishNames=['English','Hindi','Marathi','Bengali','Gujarati','Punjabi','Tamil','Telugu','Kannada','Malayalam','Odia']
$('inputLang').add(new Option('Auto · detect my language','auto'))
Object.entries(languages).forEach(([code,w],i)=>{
  for(const id of ['inputLang','coachLang'])$(id).add(new Option(code==='en-IN'?'English (India)':w.name+' · '+englishNames[i],code))
})
function locale(){return lang==='od-IN'?'or-IN':lang}
function applyLabels(){
  $('activeLanguage').textContent=words.name
  $('sample').hidden=!hasKey
  $('voiceSettings').textContent=(languages[spoken]?.name||'Auto')+' → '+words.name
  $('text').placeholder=languages[spoken]?.example||words.example
  $('activeLanguage').parentElement.setAttribute('title',words.language)
  $('date').textContent=new Date().toLocaleDateString(locale(),{weekday:'long',day:'numeric',month:'long'})
  const labels={home:'overview',plan:'autopilot',journal:'history',memory:'memory'}
  document.querySelectorAll('[data-view]').forEach(btn=>{
    if(labels[btn.dataset.view])btn.lastChild.textContent=btn.dataset.view==='home'&&lang==='en-IN'?'Home':words[labels[btn.dataset.view]]
    if(btn.classList.contains('selected'))$('pageTitle').textContent=btn.textContent
  })
  for(const [selector,key] of Object.entries({'.weekly h3':'weekly','.ring small':'days','.voice h3':'quick','.bookRecent h3':'recent','.history h3':'history','.stats>div:nth-child(2) small':'sets','.stats>div:last-child small':'reps'})){
    document.querySelector(selector).textContent=words[key]
  }
  if(!restInterval)$('clock').textContent=words.timer
  if(lang==='en-IN')document.querySelector('.bookRecent h3').textContent='Last 3 sets'
  document.querySelectorAll('.ledgerHead span').forEach((node,i)=>node.textContent=[words.exercise,words.weight,words.sets+' × '+words.reps][i])
  $('add').textContent='+ '+words.manual
  $('micLabel').textContent=lang==='en-IN'?'Bolo, set log karo':words.record
  $('parse').textContent=(lang==='en-IN'?'Check workout':words.review)+' →'
  $('speak').textContent=words.listen
  $('save').textContent=lang==='en-IN'?'Save workout':words.save
  $('remove').textContent=words.delete
  $('listenPlan').textContent=$('listenReport').textContent=words.listen
  $('recap').textContent=words.recap+' ↗'
  document.querySelector('[data-go="plan"]').firstChild.textContent=words.plan+' '
  document.querySelector('[data-go="journal"]').textContent=words.all+' ↗'
  for(const [id,text] of Object.entries({exercise:words.exercise,day:words.date,weightKg:words.weight+' (kg)',setInput:words.sets,repInput:words.reps})){
    $(id).parentElement.firstChild.textContent=text
  }
}
function languageDialog(){
  if(['generate','recap','remember','listenReport','listenPlan'].some(id=>$(id).disabled))return say('Finish the current request first.')
  $('inputLang').value=spoken
  $('coachLang').value=lang
  $('sampleLang').textContent=words.example
  $('languageBox').showModal()
}
$('chooseLanguage').onclick=$('voiceSettings').onclick=languageDialog
$('cancelLang').onclick=()=>$('languageBox').close()
$('coachLang').onchange=()=>$('sampleLang').textContent=languages[$('coachLang').value].example
$('languageForm').onsubmit=async e=>{
  e.preventDefault()
  audio?.pause()
  const newLang=$('coachLang').value
  const input=$('inputLang').value
  try{
    localStorage.setItem('fitrelay.lang.'+$('user').textContent,newLang+'|'+input)
    $('languageBox').close()
    resetPlan()
    await refresh()
    say($('voiceSettings').textContent)
  }catch(err){$('languageBox').close();say(err.message)}
}
$('sample').onclick=()=>{
  if($('text').value.trim()&&!confirm('Replace the current draft with an example?'))return
  $('text').value=languages[spoken]?.example||words.example
  $('text').focus()
}
function showOriginal(box,result){
  if(!result.original)return
  if(result.translationFailed){el(box,'span',' · Translation unavailable, showing English.');return}
  const details=el(box,'details','')
  el(details,'summary','Original · English')
  el(details,'span',result.original)
}
function updateComparison(){
  const box=$('compare'),entry=draft()
  const found=comparison(logs,entry)
  box.hidden=!found
  if(!found)return
  box.replaceChildren()
  const {previous,delta}=found
  el(box,'small',words.last+' · '+previous.day)
  el(box,'div',previous.weightKg+' kg × '+previous.sets+' × '+previous.reps)
  if(Number.isFinite(delta)&&entry.reps>0&&entry.sets>0&&entry.weightKg>=0)el(box,'strong',words.change+'  '+(delta>0?'+':'')+number(delta)+' kg')
}
$('entry').oninput=updateComparison

// Server policy permits local assets only. Use the bundled Google Fonts WOFF2
// data for FitRelay without opening a third-party connection or changing the server.
function loadBookFonts(){
  if(!window.FontFace)return
  for(const template of document.querySelectorAll('template[data-anek]')){
    const bytes=Uint8Array.from(atob(template.content.textContent),c=>c.charCodeAt(0))
    const face=new FontFace('Anek '+template.dataset.anek,bytes,{weight:'400 800',display:'swap'})
    document.fonts.add(face)
    template.remove()
  }
}
loadBookFonts()
function syncBookHeader(id){
  $('sectionTimer').append($('timer'))
}
async function loadHomeAthlete(){
  const data=$('athleteData')
  const bytes=Uint8Array.from(atob(data.content.textContent),ch=>ch.charCodeAt(0))
  data.remove()
  const image=await createImageBitmap(new Blob([bytes],{type:'image/png'}))
  for(const canvas of document.querySelectorAll('.welcomeAthlete')){
    canvas.width=image.width
    canvas.height=image.height
    canvas.getContext('2d').drawImage(image,0,0)
    canvas.classList.add('ready')
  }
  image.close()
}
loadHomeAthlete().catch(()=>document.querySelectorAll('.welcomeAthlete').forEach(c=>c.hidden=true))
function updateBookPlan(blocks){
  $('bookStart').hidden=!blocks
}
$('bookStart').onclick=()=>$('beginSession').click()
syncBookHeader('home')
const player=sessionPlayer({$,api,openDraft,voice:()=>hasKey?lang:null,quiet:()=>audio?.pause(),history:()=>logs})
const studio=startStudio({$,api,view,say,openDraft,dateKey,number,voice:()=>hasKey?lang:null})

const feeling=$('feeling')
const paceOptions=document.querySelectorAll('[data-pace]')
const details={
  normal:'Normal · Use your usual planner settings.',
  light:'Light · Half the selected time, one suggested set per exercise.',
  rest:'Rest day · Take today off. No workout saved.'
}
let pace='',checkVersion=0
function blocked(){return needsCare(feeling.value)||pace==='rest'}
function choosePace(value){
  checkVersion++
  const unsafe=needsCare(feeling.value)
  pace=unsafe?'':value
  const message=unsafe?warning:details[pace]||''
  for(const button of paceOptions){
    button.disabled=unsafe
    button.setAttribute('aria-pressed',String(button.dataset.pace===pace))
  }
  $('paceDetail').textContent=$('paceBanner').textContent=message
  $('paceBanner').hidden=!message
  $('toPlan').hidden=!pace||blocked()
  for(const id of ['quickSession','twoSets','returnStart'])$(id).disabled=blocked()
  $('generate').hidden=!hasKey||blocked()
  $('localPlan').hidden=blocked()
  if(unsafe)$('feelStatus').textContent='Pause training'
  resetPlan()
}
function editFeeling(){
  $('feelStatus').textContent=hasKey?'Choose a pace yourself or ask for a suggestion.':'Prism unavailable. Choose manually.'
  choosePace('')
}
feeling.oninput=editFeeling
$('clearFeel').onclick=()=>{feeling.value='';editFeeling()}
$('toPlan').onclick=()=>view('plan')
for(const button of paceOptions)button.onclick=()=>choosePace(button.dataset.pace)
$('suggest').onclick=async()=>{
  const text=feeling.value.trim()
  if(needsCare(text))return editFeeling()
  const status=$('feelStatus')
  if(!text||text.length>400){status.textContent='Enter a check-in of up to 400 characters.';return}
  const version=++checkVersion
  status.textContent='Checking with Prism…'
  $('suggest').disabled=true
  try{
    const result=await api('readiness',{text})
    if(version!==checkVersion)return
    if(result.warning)return editFeeling()
    if(!Object.hasOwn(details,result.choice))throw Error()
    status.textContent='Prism suggests '+result.choice+'. You can change it below.'
    choosePace(result.choice)
  }catch{
    if(version===checkVersion)status.textContent='Prism unavailable. Choose manually.'
  }finally{$('suggest').disabled=!hasKey||feeling.disabled}
}

const renderJournal=setupJournal({$,api,refresh,say})
setupScan({$,api,refresh,say,openDraft})

const move=$('tutorialMove'),dialect=$('tutorialLang'),play=$('tutorialPlay')
const script=$('tutorialScript'),info=$('tutorialStatus'),clips=new Map()
let tutorialVersion=0,playing
for(const name of Object.keys(tutorials))move.add(new Option(name,name))
const tutorialNames={bn:'Bengali',gu:'Gujarati',pa:'Punjabi',ta:'Tamil',te:'Telugu',kn:'Kannada',ml:'Malayalam',od:'Odia'}
for(const [code,name] of Object.entries(tutorialNames))dialect.add(new Option(name,code+'-IN'))
function resetTutorial(){
  const video=$('dubVideo')
  video.pause()
  const language=dialect.value
  $('dubBox').hidden=move.value!=='Air squat'
  if(!$('dubBox').hidden&&video.dataset.lang!==language){
    video.dataset.lang=language
    const track=document.createElement('track')
    track.kind='captions'
    track.srclang=language
    track.label=dialect.selectedOptions[0].textContent
    track.src='/air-'+language+'.vtt'
    track.default=true
    video.replaceChildren(track)
    video.src='/air-'+language+'.mp4'
    video.load()
    $('dubLabel').textContent=['hi-IN','mr-IN'].includes(language)?'Dubbed with Sarvam Content Studio':'Narrated with Sarvam Bulbul'
  }
  tutorialVersion++
  playing?.pause()
  playing=null
  script.lang=dialect.value
  script.textContent=tutorials[move.value][dialect.value]
  play.hidden=!hasKey
  play.disabled=false
  play.textContent='Play tutorial'
  info.textContent=hasKey?'First play uses Sarvam Bulbul. Replay is free on this page.':'Read the steps above. Audio is unavailable.'
}
move.onchange=dialect.onchange=resetTutorial
$('dubVideo').onerror=()=>{$('dubLabel').textContent='Video unavailable. Follow the written steps below.'}
$('dubVideo').onplay=()=>{
  tutorialVersion++
  audio?.pause()
  playing=null
  play.disabled=false
  play.textContent='Play tutorial audio'
  info.textContent=''
}
play.onclick=async()=>{
  $('dubVideo').pause()
  if(playing&&!playing.paused)return resetTutorial()
  const version=++tutorialVersion
  const key=move.value+'/'+dialect.value
  audio?.pause()
  play.disabled=true
  info.textContent='Preparing audio...'
  try{
    if(!clips.has(key)){
      const r=await api('tutorial',{exercise:move.value,language:dialect.value})
      clips.set(key,r.audio)
    }
    if(version!==tutorialVersion)return
    playing=audio=new Audio('data:audio/wav;base64,'+clips.get(key))
    playing.onended=()=>{if(version===tutorialVersion)resetTutorial()}
    await playing.play()
    if(version!==tutorialVersion)return
    play.textContent='Stop audio'
    info.textContent='Playing '+move.value
  }catch{
    if(version!==tutorialVersion)return
    clips.delete(key)
    info.textContent='Audio unavailable. Follow the written steps above.'
  }finally{if(version===tutorialVersion)play.disabled=false}
}

setupTalk({$,blocked,view,quiet:()=>audio?.pause()})

let weekKey='',weekBusy=false
function showWeek(week,enabled){
  const key=JSON.stringify(week)
  $('weeklyDates').textContent=week.monday+' to '+week.today+' (IST)'
  $('weeklyNumbers').textContent=week.days?
    week.days+' training '+(week.days===1?'day':'days')+' · '+week.sets+' sets · '+number(week.volumeKg)+' kg lifted':
    'Log your first set this week to see a summary.'
  $('weeklyAsk').hidden=!enabled||!week.days
  if(weekKey!==key){
    weekKey=key
    $('weeklyText').textContent=enabled&&week.days?'Only dates and totals go to Sarvam Managed Agents. Uses two requests.':''
  }
}
$('weeklyAsk').onclick=async()=>{
  if(weekBusy)return
  const key=weekKey
  weekBusy=$('weeklyAsk').disabled=true
  $('weeklyText').textContent='Reviewing your week...'
  try{
    const {report,summary}=await api('weekly')
    if(key!==weekKey)return
    showWeek(summary,true)
    $('weeklyText').textContent=report
  }catch(e){
    if(key===weekKey)$('weeklyText').textContent=e.message
  }finally{weekBusy=$('weeklyAsk').disabled=false}
}
