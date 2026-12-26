const live = location.origin==='http://127.0.0.1:8765';
if(live){
 for(const n of document.querySelectorAll("main > section ~ *"))n.hidden=true;
 el('intro').textContent='Start the conversation, allow microphone access, then speak when you see “Listening”.';
 el('line').closest('details').hidden=true;
 el('voice').hidden=true;
 document.querySelector('label[for=voice]').hidden=true;
 document.body.classList.add('live');
 const section=document.querySelector('section');
 section.insertAdjacentHTML('beforebegin','<div class="grid"></div>');
 const grid=document.querySelector('.grid');grid.append(section);
 grid.insertAdjacentHTML('beforeend',`<aside><small>SESSION REVIEW</small><h2>Speaking notes</h2>
 <div id="report" aria-live="polite"></div>
 <p>Indicative scores from the transcript only. Pronunciation and vocal delivery aren’t assessed.</p></aside>`);
 el('goal').insertAdjacentHTML('afterend',`
 <div class="settings">
 <div><label for="speaker">Voice</label><select id="speaker">
 <option value="bf_emma">Emma · UK</option><option value="bm_george">George · UK</option><option value="bf_lily">Lily · UK</option>
 <option value="af_heart">Heart · US</option><option value="am_michael">Michael · US</option><option value="am_puck">Puck · US</option><option value="windows">Windows · US</option></select></div>
 <div><label for="model">Conversation model</label><select id="model"><option value="fast">Luna · Low effort</option><option value="deep">Astra · Low effort</option></select></div>
 </div>
 <div id="dialog" aria-live="polite"></div>
 <button id="start">Start conversation</button><button id="finish">End &amp; review</button>
 <audio id="player" controls style="display:block;width:100%;margin-top:12px"></audio>`);
 el('play').textContent='Replay';
 el('stop').textContent='Stop';
 el('status').after(Object.assign(document.createElement('p'),{textContent:'Microphone audio is transcribed on this computer. Text goes to Codex using your account. Stop ends listening. Changing scenes clears the conversation.'}));
 const player=el('player'), history=[], status=s=>el('status').textContent=s;
 let run=0,stream,context,recorder,url,controller,frame,liveMode=false;
 const report=el('report');
 let ending=false;
 function current(){return scenes[el('scene').value]}
 function sceneInfo(){return current().slice(0,5).join(' | ')+' | First field is location, second is learner goal, third is opening, then your name and personality.'}
 function summary(){
  const lines=history.filter(t=>t.role==='user');
  report.textContent=lines.length+' replies · '+lines.reduce((n,t)=>n+t.text.trim().split(/\s+/).length,0)+' words';
  for(const key of ['Clarity','Grammar','Vocabulary','Interaction']){
   const row=document.createElement('p');row.textContent=key+'   — / 25';report.append(row);
  }
  report.append('Say “end practice” or select End & review for a score, a suggested rewrite and a challenge.');
 }
 async function finish(){
  halt();ending=false;const id=run;
  if(!history.some(t=>t.role==='user')){report.textContent='Speak at least once to get feedback.';return}
  el('start').disabled=el('finish').disabled=true;
  status('Conversation ended. Microphone off.');
  report.textContent='Reviewing your words…';
  try{
   const r=JSON.parse(await post('/review',{scene:sceneInfo(),history:history.slice(-100)},id));
   if(id!==run)return;
   report.replaceChildren();
   function put(tag,text){const n=document.createElement(tag);n.textContent=text;report.append(n);return n}
   const keys=['clarity','grammar','vocabulary','interaction'];
   put('h2',keys.reduce((n,k)=>n+r[k],0)+' / 100');
   if(history.filter(t=>t.role==='user').length<3)put('p','Short sample · provisional marks');
   for(const k of keys){
    put('span',k[0].toUpperCase()+k.slice(1)+' · '+r[k]+'/25');
    const bar=put('progress','');bar.max=25;bar.value=r[k];
   }
   for(const [k,label] of Object.entries({strength:'What worked',quote:'You said',rewrite:'Try saying',advice:'Why it helps',practice:'Next challenge'})){
    if(r[k]){put('b',label);put('p',r[k])}
   }
   el('start').textContent='Continue';
   if(innerWidth<801)report.scrollIntoView({behavior:'smooth'});
  }catch{if(id===run)report.textContent='Could not finish the review. Select End & review to retry.'}
  finally{if(id===run)el('start').disabled=el('finish').disabled=false}
 }
 function add(role,text){
  history.push({role,text});
  const p=document.createElement('p');
  p.className=role==='user'?'mine':'';
  p.textContent=(role==='user'?'You':current()[3]||'Partner')+' · '+text;
  summary();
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
  el('start').disabled=el('finish').disabled=false;ending=false;status('Stopped. Microphone off.');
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
   const blob=await post('/say',{text:el('line').value,slow,voice:el('speaker').value},id);
   if(id!==run)return;
   if(url)URL.revokeObjectURL(url);
   player.src=url=URL.createObjectURL(blob);
   player.onended=()=>{if(id!==run)return;if(ending)finish();else if(liveMode)listen(id);else status('Press Start conversation to speak.')};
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
   if(/^(?:please )?(?:stop|end|finish) (?:the |this )?(?:practice|conversation|session)[.!?]?$/i.test(text.trim()))return finish();
   add('user',text);
   status('Waiting for Codex…');error='Codex could not reply. Check the connection and sign-in.';
   const result=await post('/reply',{scene:sceneInfo(),model:el('model').value,history:history.slice(-20)},id);
   if(id!==run)return;
   const farewell=/\b(?:goodbye|bye(?: bye)?|see you (?:tomorrow|later|soon|next week)|talk to you later|have a (?:good|nice) (?:day|evening|weekend)|take care)[.! ,]*$/i;
   ending=result.trim().startsWith('[END]')||farewell.test(result.trim())||
    (farewell.test(text.trim())&&!result.trim().endsWith('?'));
   if(ending)release();
   el('line').value=result.replace(/^\s*\[END\]\s*/,'');
   add('assistant',el('line').value);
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
 el('finish').onclick=finish;
 el('stop').onclick=halt;
 el('stop').insertAdjacentHTML('afterend','<button id="reset">New session</button>');
 el('scene').onchange=()=>{halt();history.length=0;el('dialog').replaceChildren();player.removeAttribute('src');changeScene();
  el('speaker').value=current()[5]||(['4','5'].includes(el('scene').value)?'af_heart':'bf_emma');
  el('start').textContent='Start conversation';
  add('assistant',el('line').value);
 };
 el('reset').onclick=el('scene').onchange;
 el('scene').onchange();
 for(const key of ['play','slow'])el(key).onclick=()=>{halt();playLine(run,key==='slow')};
 player.onplay=()=>{if(recorder?.state==='recording'){halt();status('Paused to avoid recording playback. Press Replay.')}};
 window.addEventListener('pagehide',halt);
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&liveMode)halt()});
}
