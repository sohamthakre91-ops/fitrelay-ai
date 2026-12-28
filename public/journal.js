export function setupJournal({$,api,refresh,say}){
 const modal=$('journalDialog'),text=$('journalText'),mic=$('journalMic')
 const status=$('journalStatus'),save=$('journalSave'),cancel=$('journalCancel')
 let nonce,recorder,stream,timer
 function release(){
  clearTimeout(timer)
  stream?.getTracks().forEach(track=>track.stop())
  stream=recorder=null
 }
 function lock(value){
  text.disabled=save.disabled=mic.disabled=value
 }
 function discard(){
  nonce=null
  release()
  text.value=''
  modal.close()
 }
 cancel.onclick=discard
 modal.oncancel=e=>{e.preventDefault();if(!cancel.disabled)discard()}
 $('journalOpen').onclick=()=>{
  nonce=crypto.randomUUID()
  status.textContent=''
  mic.textContent='Record note'
  lock(false)
  modal.showModal()
 }
 mic.onclick=async()=>{
  if(recorder?.state==='recording'){recorder.stop();return}
  const id=nonce
  lock(true)
  status.textContent='Waiting for microphone…'
  try{
   const audio=await navigator.mediaDevices.getUserMedia({audio:true})
   if(nonce!==id){audio.getTracks().forEach(t=>t.stop());return}
   stream=audio
   const type=['audio/webm','audio/mp4'].find(t=>MediaRecorder.isTypeSupported(t))
   if(!type)throw Error()
   const chunks=[]
   const rec=recorder=new MediaRecorder(stream,{mimeType:type})
   rec.ondataavailable=e=>chunks.push(e.data)
   rec.onstop=async()=>{
    if(nonce!==id)return
    release()
    mic.disabled=true
    mic.textContent='Record note'
    status.textContent='Transcribing…'
    try{
     const result=await api('dictate',new Blob(chunks,{type}))
     if(nonce!==id)return
     text.value=[text.value.trim(),result.text].filter(Boolean).join('\n')
     status.textContent=result.raw?'Raw transcript. Check the wording.':'Review your note before saving.'
    }catch(e){if(nonce===id)status.textContent=e.message+' Type your note below.'}
    finally{if(nonce===id)lock(false)}
   }
   rec.start()
   mic.disabled=false
   mic.textContent='Stop recording'
   status.textContent='Recording…'
   timer=setTimeout(()=>{if(rec.state==='recording')rec.stop()},25000)
  }catch{
   if(nonce!==id)return
   release()
   lock(false)
   status.textContent='Microphone unavailable. Type your note below.'
  }
 }
 save.onclick=async()=>{
  if(!text.value.trim()||text.value.length>1500){
   status.textContent='Enter a note of 1–1500 characters.'
   return
  }
  lock(true)
  cancel.disabled=true
  try{
   await api('journal-save',{note:text.value.trim(),nonce,confirm:true})
   discard()
  }catch(e){status.textContent=e.message;return}
  finally{cancel.disabled=false;lock(false)}
  try{await refresh();$('journalList').firstElementChild.open=true}
  catch{say('Saved. Reload to refresh History.')}
 }
 return (notes=[],voice)=>{
  mic.hidden=!(voice&&navigator.mediaDevices?.getUserMedia&&window.MediaRecorder)
  $('journalOpen').textContent=mic.hidden?'Write note':'Voice note'
  $('journalInfo').textContent=mic.hidden?'Type your note. Only confirmed text is saved.':
    'Record up to 25 seconds with Sarvam Dictate or type below. Only your confirmed text is saved.'
  const list=$('journalList')
  list.replaceChildren()
  if(!notes.length)list.textContent='Add a note about today’s workout.'
  for(const entry of notes){
   const item=document.createElement('details'),heading=document.createElement('summary'),p=document.createElement('p')
   heading.textContent=new Date(entry.created).toLocaleString('en-IN')+' · '+entry.note.slice(0,44)+(entry.note.length>44?'…':'')
   p.textContent=entry.note
   item.append(heading,p)
   list.append(item)
  }
 }
}
