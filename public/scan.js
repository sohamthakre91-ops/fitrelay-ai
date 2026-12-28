export function setupScan({$,api,refresh,say,openDraft}){
 const dialog=$('scanDialog'),body=$('scanRows'),review=$('scanReview'),status=$('scanStatus')
 let busy=false,token
 const fields=[['day','Date','date'],['exercise','Exercise','text'],['sets','Sets','number',100],['reps','Reps','number',1000],['weightKg','Kg','number',3000]]
 function lock(value){
  busy=value
  for(const el of dialog.querySelectorAll('button,input'))el.disabled=value
 }
 function reset(message=''){
  token=null
  body.replaceChildren()
  status.textContent=message
  $('scanPick').hidden=false
  review.hidden=true
 }
 $('scanOpen').onclick=()=>{reset();dialog.showModal()}
 dialog.oncancel=e=>{if(busy)e.preventDefault()}
 $('scanClose').onclick=()=>{dialog.close();reset()}
 $('scanManual').onclick=()=>{dialog.close();reset();openDraft()}
 function addRow(row){
  const tr=body.insertRow()
  for(const [key,title,type,max] of fields){
   const label=document.createElement('label'),input=document.createElement('input')
   label.textContent=title
   input.name=key
   input.type=type
   input.required=true
   if(max){
    input.min=key==='weightKg'?0:1
    input.max=max
    input.step=key==='weightKg'?'any':1
   }else if(type==='text')input.maxLength=80
   input.value=row[key]??''
   label.append(input)
   if(row.unclear.includes(key)){
    const hint=document.createElement('small')
    hint.textContent=input.value?'Check value':'Missing'
    label.append(hint)
    label.className='unclear'
    input.oninput=()=>{
     hint.textContent=input.value?'Check value':'Missing'
     hint.hidden=input.validity.valid
     label.classList.toggle('unclear',!hint.hidden)
    }
   }
   tr.insertCell().append(label)
  }
  const del=document.createElement('button')
  del.type='button'
  del.textContent='Delete'
  del.onclick=()=>{
   tr.remove()
   if(!body.rows.length)reset('All rows removed. Nothing saved.')
  }
  tr.insertCell().append(del)
 }
 async function read(input){
  const file=input.files[0]
  input.value=''
  if(!file||busy)return
  if(!['image/jpeg','image/png'].includes(file.type)||file.size>10485760)return reset('Choose a JPEG or PNG up to 10 MiB.')
  lock(true)
  $('scanPick').hidden=true
  status.textContent='Reading your workout chart…'
  try{
   const data=await api('scan',file)
   token=data.token
   data.rows.forEach(addRow)
   review.hidden=false
   status.textContent='Review your workout'
  }catch(e){reset(e.message||'Scan failed. Enter manually.')}
  finally{lock(false)}
 }
 for(const [btn,id] of [['scanTake','scanCamera'],['scanUpload','scanFile']]){
  $(btn).onclick=()=>$(id).click()
  $(id).onchange=()=>read($(id))
 }
 review.onsubmit=async e=>{
  e.preventDefault()
  if(busy||!token)return
  const rows=Array.from(body.rows,tr=>Object.fromEntries(Array.from(tr.querySelectorAll('input'),input=>
   [input.name,input.type==='number'?input.valueAsNumber:input.value.trim()])))
  lock(true)
  status.textContent='Saving…'
  try{
   await api('scan-save',{token,rows})
   dialog.close()
   reset()
  }catch(e){status.textContent=e.message;dialog.scrollTop=0;return}
  finally{lock(false)}
  try{await refresh();say('Workout saved.')}
  catch{say('Saved. Reload to refresh History.')}
 }
}
