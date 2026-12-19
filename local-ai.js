/* Shared structured review validator and on-device UI. */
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
function reviewInstruction(prompt){return prompt+'\n\nReturn structured JSON only. If AI policy disallows any review set stopped true and explain. Otherwise set stopped false and return exactly five ratings using keys fit, audience, evidence, angle, format. Unknown scores are null. Return at most three actions and claims needing verification. Keep each evidence, reason and action concise to fit the context window. No external verification.'}
function reviewGates(val){return Object.fromEntries(REVIEW_KEYS.map(k=>[k,k==='fit'?!!(val('eventUrl')&&val('criteria')):k==='format'?!!(val('eventUrl')&&val('requirements')):true]));}
if(typeof module!=='undefined')module.exports={validateReview,REVIEW_SCHEMA,REVIEW_KEYS,reviewInstruction,reviewGates};
if(typeof document!=='undefined'&&document.getElementById('localRun')){
 const run=document.getElementById('localRun'),stop=document.getElementById('localStop'),consent=document.getElementById('localConsent'),status=document.getElementById('localStatus'),output=document.getElementById('localOutput');
 let controller=null,resultFingerprint=null;
 const select=document.getElementById('localModel'),note=document.getElementById('modelNote');
 for(const m of [...LOCAL_MODELS,...CLOUD_MODELS])select.add(new Option(m.name,m.id));
 select.value=localSupported('chrome')?'chrome':LOCAL_MODELS[0].id;
 const api=()=>engineSupported(select.value);
 const modelLabel=()=>select.selectedOptions[0].textContent;
 function modelNote(){const m=LOCAL_MODELS.find(m=>m.id===select.value);note.textContent=isCloudModel(select.value)?'Cloud pilot · sends the draft to Cloudflare only after explicit consent; quota and account availability may stop requests.':m?'WebLLM · estimated model VRAM '+(m.memory/1024).toFixed(1)+' GB (not total device RAM). Loads third-party library and weights only after consent. Model licenses vary.':'Chrome device model; availability varies.';}
 select.addEventListener('change',()=>{modelNote();sync()});modelNote();
 const allowed=()=>policyOk()&&consent.checked&&!!val('abstract');
 function sync(){
  if(resultFingerprint!==null&&(resultFingerprint!==fingerprint()||!allowed())){
   output.replaceChildren();resultFingerprint=null;status.textContent='Draft or policy changed. Run a fresh review if permitted.';
  }
  run.disabled=!!controller||!allowed()||!api();select.disabled=!!controller;for(const id of ['cloudEndpoint','cloudToken','cloudConsent'])document.getElementById(id).disabled=!!controller;
  stop.disabled=!controller;
  if(!controller&&!api())status.textContent='Selected engine is not available in this browser. Try another engine or use the manual rubric.';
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
  controller=new AbortController();const signal=controller.signal;const snapshot=fingerprint(),prompt=makePrompt(),modelId=select.value,label=modelLabel();
  const gates=reviewGates(val);
  let session;output.replaceChildren();resultFingerprint=null;sync();status.textContent='Preparing '+label+'…';
  try{
   session=await createReviewEngine(modelId,{signal,onProgress:text=>{if(!signal.aborted)status.textContent=text}});
   if(signal.aborted||snapshot!==fingerprint()||!allowed())return;
   status.textContent='Evaluating this draft with '+label+'…';
   const response=await session.review(reviewInstruction(prompt),REVIEW_SCHEMA);
   if(signal.aborted||snapshot!==fingerprint()||!allowed()){status.textContent='Draft changed; result discarded.';return;}
   render(validateReview(response,gates));resultFingerprint=snapshot;status.textContent='Finished with '+label+'. Advisory output only; no manual rubric ratings changed.';
  }catch(e){status.textContent=signal.aborted?'Review stopped.':'Review unavailable: '+(e?.message||'Unknown error')+'. Manual review remains available.'}
  finally{try{session?.close()}catch{} controller=null;sync();}
 };
 stop.onclick=()=>{controller?.abort();status.textContent='Stopping…'};
 consent.addEventListener('change',sync);
 document.addEventListener('input',sync);
 document.addEventListener('click',()=>queueMicrotask(sync));
 sync();
}
