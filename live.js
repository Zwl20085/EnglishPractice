const live = location.origin==='http://127.0.0.1:8765';
if(live){
 for(const n of document.querySelectorAll("main > section ~ *"))n.hidden=true;
 el('intro').textContent='Start the conversation, allow microphone access, then speak when you see “Listening”.';
 el('line').closest('details').hidden=true;
 el('voice').hidden=true;
 document.querySelector('label[for=voice]').hidden=true;
 el('goal').insertAdjacentHTML('afterend',`
 <div id="dialog" style="max-height:32vh;overflow:auto" aria-live="polite"></div>
 <button id="start" style="background:#165646;color:white">Start conversation</button>
 <audio id="player" controls style="display:block;width:100%;margin-top:12px"></audio>`);
 el('play').textContent='Replay';
 el('stop').textContent='Stop';
 el('status').after(Object.assign(document.createElement('p'),{textContent:'Microphone audio is transcribed on this computer. Text goes to Codex using your account. Stop ends listening. Changing scenes clears the conversation.'}));
 const player=el('player'), history=[], status=s=>el('status').textContent=s;
 let run=0,stream,context,recorder,url,controller,frame,liveMode=false;
 function add(role,text){
  history.push({role,text});
  const p=document.createElement('p');
  p.textContent=(role==='user'?'You · ':'Partner · ')+text;
  el('dialog').append(p);el('dialog').scrollTop=el('dialog').scrollHeight;
 }
 function release(){
  cancelAnimationFrame(frame);
  if(recorder?.state==='recording'){recorder.onstop=null;recorder.stop()}
  stream?.getTracks().forEach(t=>t.stop());stream=null;
  context?.close();context=null;
 }
 function halt(){
  run++;liveMode=false;controller?.abort();release();player.pause();player.onended=null;
  el('start').disabled=false;status('Stopped. Microphone off.');
 }
 function fail(id,msg){if(id===run){halt();status(msg)}}
 async function post(path,data,id){
  controller=new AbortController();
  const r=await fetch(path,{method:'POST',headers:{'X-Practice':'1'},body:data instanceof Blob?data:JSON.stringify(data),signal:controller.signal});
  if(!r.ok||id!==run)throw Error(path);
  return path==='/say'?r.blob():r.text();
 }
 async function playLine(id,slow=false){
  try{
   status('Preparing audio…');
   const blob=await post('/say',{text:el('line').value,slow},id);
   if(id!==run)return;
   if(url)URL.revokeObjectURL(url);
   player.src=url=URL.createObjectURL(blob);
   player.onended=()=>{if(id!==run)return;if(liveMode)listen(id);else status('Press Start conversation to speak.')};
   status('Partner speaking…');
   try{await player.play()}catch{if(id===run)status('Press ▶ on the audio player to continue.')}
  }catch{fail(id,'Audio failed. Check the local Windows voice and server.')}
 }
 function listen(id){
  if(id!==run)return;
  try{
   const analyser=context.createAnalyser();
   const source=context.createMediaStreamSource(stream);source.connect(analyser);
   const samples=new Float32Array(1024),chunks=[];
   const rec=recorder=new MediaRecorder(stream);
   rec.ondataavailable=e=>chunks.push(e.data);
   rec.onstop=()=>{source.disconnect();if(id===run)answer(id,new Blob(chunks,{type:rec.mimeType}))};
   rec.onerror=()=>fail(id,'Recording failed. Please restart.');
   rec.start();status('Listening… Speak now.');
   const begin=performance.now();let last=0,heard=0;
   function check(now){
    if(id!==run||rec.state!=='recording')return;
    analyser.getFloatTimeDomainData(samples);
    const rms=Math.sqrt(samples.reduce((a,b)=>a+b*b,0)/samples.length);
    if(rms>.014){last=now;heard++}
    if(heard>4&&(now-last>1600||now-begin>45000)){rec.stop();return}
    if(now-begin>45000){fail(id,'No speech detected. Check your microphone and press Start.');return}
    frame=requestAnimationFrame(check);
   }
   frame=requestAnimationFrame(check);
  }catch{fail(id,'Unable to record. Check microphone permissions.')}
 }
 async function answer(id,blob){
  let error='Transcription failed. Check the local speech model.';
  try{
   status('Transcribing…');
   const text=await post('/listen',blob,id);
   if(id!==run)return;
   if(!text)return listen(id);
   add('user',text);
   if(/^stop (practice|conversation)[.!?]?$/i.test(text)){halt();return}
   status('Waiting for Codex…');error='Codex could not reply. Check the connection and sign-in.';
   const result=await post('/reply',{scene:el('promptText').textContent,history:history.slice(-20)},id);
   if(id!==run)return;
   add('assistant',result);el('line').value=result;
   await playLine(id);
  }catch{fail(id,error)}
 }
 el('start').onclick=async()=>{
  halt();const id=run;el('start').disabled=true;status('Allow microphone access…');
  try{
   context=new AudioContext();await context.resume();
   const mic=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}});
   if(id!==run){mic.getTracks().forEach(t=>t.stop());return}
   stream=mic;liveMode=true;
   if(!history.length)add('assistant',el('line').value);
   playLine(id);
  }catch{fail(id,'Microphone unavailable. Allow microphone access in the address bar, then press Start.')}
 };
 el('stop').onclick=halt;
 el('scene').onchange=()=>{halt();history.length=0;el('dialog').replaceChildren();player.removeAttribute('src');changeScene()};
 for(const key of ['play','slow'])el(key).onclick=()=>{halt();playLine(run,key==='slow')};
 player.onplay=()=>{if(recorder?.state==='recording'){halt();status('Paused to avoid recording playback. Press Replay.')}};
 window.addEventListener('pagehide',halt);
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&liveMode)halt()});
}
