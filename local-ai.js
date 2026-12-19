/* Optional Chrome Prompt API review; no network model provider, no API key. */
'use strict';
const REVIEW_KEYS=['fit','audience','evidence','angle','format'];
const REVIEW_SCHEMA={
 type:'object',properties:{
  stopped:{type:'boolean'},reason:{type:'string'},
  ratings:{type:'array',items:{type:'object',properties:{
    key:{type:'string',enum:REVIEW_KEYS},score:{type:['integer','null']},evidence:{type:'string'},reason:{type:'string'}
  },required:['key','score','evidence','reason']}},
  actions:{type:'array',items:{type:'object',properties:{field:{type:'string'},action:{type:'string'},why:{type:'string'}},required:['field','action','why']}},
  claims:{type:'array',items:{type:'object',properties:{claim:{type:'string'},check:{type:'string'}},required:['claim','check']}}
 },required:['stopped','reason','ratings','actions','claims']
};
function validateReview(raw,sourceGates){
 const r=JSON.parse(raw);
 if(!r||typeof r.stopped!=='boolean'||typeof r.reason!=='string')throw Error('Invalid review object.');
 if(r.stopped)return {stopped:true,reason:r.reason};
 if(!Array.isArray(r.ratings)||r.ratings.length!==5||!Array.isArray(r.actions)||!Array.isArray(r.claims)||r.actions.length>3)throw Error('Invalid review structure.');
 const seen=new Set();
 const ratings=r.ratings.map(x=>{
  if(!x||!REVIEW_KEYS.includes(x.key)||seen.has(x.key)||!(x.score===null||Number.isInteger(x.score)&&x.score>=0&&x.score<=3)||typeof x.evidence!=='string'||typeof x.reason!=='string')throw Error('Invalid rubric rating.');
  seen.add(x.key);
  if(!sourceGates[x.key]||!x.evidence.trim())return {...x,score:null,reason:!sourceGates[x.key]?'Official criteria or format source missing.': 'No evidence cited.'};
  return x;
 });
 for(const x of r.actions)if(!x||!['field','action','why'].every(k=>typeof x[k]==='string'&&x[k].trim()))throw Error('Invalid action.');
 for(const x of r.claims)if(!x||!['claim','check'].every(k=>typeof x[k]==='string'))throw Error('Invalid claim.');
 return {stopped:false,ratings,actions:r.actions,claims:r.claims,reason:r.reason};
}
if(typeof module!=='undefined')module.exports={validateReview,REVIEW_SCHEMA};
if(typeof document!=='undefined'){
 const run=document.getElementById('localRun'),stop=document.getElementById('localStop'),consent=document.getElementById('localConsent'),status=document.getElementById('localStatus'),output=document.getElementById('localOutput');
 let controller=null,resultFingerprint=null;
 const api=()=>globalThis.LanguageModel;
 const allowed=()=>policyOk()&&consent.checked&&!!val('abstract');
 function sync(){
  if(resultFingerprint!==null&&(resultFingerprint!==fingerprint()||!allowed())){
   output.replaceChildren();resultFingerprint=null;status.textContent='Draft or policy changed. Run a fresh review if permitted.';
  }
  run.disabled=!!controller||!allowed()||!api();
  stop.disabled=!controller;
  if(!controller&&!api())status.textContent='This browser does not expose on-device AI. Use the manual rubric or copy the review prompt if permitted.';
 }
 function add(parent,tag,text){const n=document.createElement(tag);n.textContent=text;parent.append(n);return n}
 function render(r){
  output.replaceChildren();
  if(r.stopped){add(output,'p','Review stopped: '+r.reason);return;}
  add(output,'h3','AI suggestions — inspect before use');
  for(const key of REVIEW_KEYS){
   const x=r.ratings.find(a=>a.key===key),card=add(output,'div','');card.className='result';
   add(card,'h3',RUBRIC.find(d=>d.key===key).name+' · '+(x.score===null?'Unknown':x.score+'/3'));
   add(card,'p',x.reason);add(card,'p','Evidence: '+x.evidence);
  }
  add(output,'h3','Priority actions');
  for(const [i,x] of r.actions.entries())add(output,'p',(i+1)+'. '+x.field+': '+x.action+' — '+x.why);
  add(output,'h3','Claims to verify');
  if(!r.claims.length)add(output,'p','None identified by this model; this does not verify claims.');
  for(const x of r.claims)add(output,'p',x.claim+' — '+x.check);
 }
 run.onclick=async()=>{
  if(!allowed()||!api()||controller)return;
  controller=new AbortController();const signal=controller.signal;const snapshot=fingerprint(),prompt=makePrompt();
  const gates=Object.fromEntries(REVIEW_KEYS.map(k=>[k,k==='fit'?!!(val('eventUrl')&&val('criteria')):k==='format'?!!(val('eventUrl')&&val('requirements')):true]));
  let session;output.replaceChildren();resultFingerprint=null;sync();status.textContent='Checking browser model availability…';
  try{
   const model=api(),options={expectedInputs:[{type:'text',languages:['en']}],expectedOutputs:[{type:'text',languages:['en']}]};
   const availability=await model.availability(options);
   if(availability==='unavailable')throw Error('On-device model unavailable for this hardware or language.');
   if(signal.aborted||snapshot!==fingerprint()||!allowed())return;
   status.textContent='Preparing local model (a first-time download may take a while)…';
   session=await model.create({...options,signal,monitor(m){m.addEventListener('downloadprogress',e=>{if(!signal.aborted)status.textContent='Downloading browser model: '+Math.round(e.loaded*100)+'%';})}});
   if(signal.aborted||snapshot!==fingerprint()||!allowed())return;
   status.textContent='Evaluating this draft locally…';
   const instruction=prompt+'\n\nReturn structured JSON only. If AI policy disallows any review set stopped true and explain. Otherwise set stopped false and return exactly five ratings using keys fit, audience, evidence, angle, format. Unknown scores are null. Return at most three actions and claims needing verification. Do not fetch sources, infer acceptance, or claim external verification.';
   const response=await session.prompt(instruction,{responseConstraint:REVIEW_SCHEMA,signal});
   if(signal.aborted||snapshot!==fingerprint()||!allowed()){status.textContent='Draft changed; result discarded.';return;}
   render(validateReview(response,gates));resultFingerprint=snapshot;status.textContent='Finished on-device. Advisory output only; no manual rubric ratings changed.';
  }catch(e){status.textContent=signal.aborted?'Review stopped.':'Local review unavailable: '+(e?.message||'Unknown error')+'. Manual review remains available.'}
  finally{try{session?.destroy()}catch{} controller=null;sync();}
 };
 stop.onclick=()=>{controller?.abort();status.textContent='Stopping…'};
 consent.addEventListener('change',sync);
 document.addEventListener('input',sync);
 document.addEventListener('click',()=>queueMicrotask(sync));
 sync();
}
