/* WebLLM runs in a dedicated worker; no hosted inference. */
'use strict';
const WEBLLM_VERSION='0.2.79';
const LOCAL_MODELS=[
 {id:'Qwen2.5-1.5B-Instruct-q4f32_1-MLC',name:'Qwen 2.5 1.5B · lighter',memory:1889},
 {id:'Qwen2.5-3B-Instruct-q4f32_1-MLC',name:'Qwen 2.5 3B',memory:2894},
 {id:'Llama-3.2-3B-Instruct-q4f32_1-MLC',name:'Llama 3.2 3B',memory:2952},
 {id:'Phi-3.5-mini-instruct-q4f32_1-MLC',name:'Phi 3.5 Mini',memory:5484}
];
function localSupported(id){return id==='chrome'?!!globalThis.LanguageModel:!!globalThis.navigator?.gpu&&!!globalThis.Worker&&globalThis.isSecureContext}
async function createLocalEngine(id,{signal,onProgress=()=>{},workerFactory=()=>new Worker('./webllm-worker.js',{type:'module'})}={}){
 if(signal?.aborted)throw new Error('Review stopped.');
 if(id==='chrome'){
  const model=globalThis.LanguageModel;
  if(!model)throw Error('Chrome Prompt API unavailable');
  const options={expectedInputs:[{type:'text',languages:['en']}],expectedOutputs:[{type:'text',languages:['en']}]};
  if(await model.availability(options)==='unavailable')throw Error('Browser model unavailable');
  if(signal?.aborted)throw Error('Review stopped.');
  const session=await model.create({...options,signal,monitor(m){m.addEventListener('downloadprogress',e=>onProgress('Browser model download: '+Math.round(e.loaded*100)+'%'))}});
  return {review:(prompt,schema)=>session.prompt(prompt,{responseConstraint:schema,signal}),close:()=>session.destroy()};
 }
 if(!LOCAL_MODELS.some(m=>m.id===id))throw Error('Unknown local model.');
 if(!localSupported(id))throw Error('WebGPU unavailable. Use a compatible HTTPS browser/device or manual review.');
 const worker=workerFactory();
 let next=0,pending=new Map(),closed=false;
 const close=()=>{if(closed)return;closed=true;worker.terminate();signal?.removeEventListener('abort',close);for(const p of pending.values())p.reject(Error('Local model stopped'));pending.clear()};
 signal?.addEventListener('abort',close,{once:true});
 worker.onmessage=({data})=>{
  if(data.kind==='progress'){onProgress(data.text);return;}
  const p=pending.get(data.request);if(!p)return;pending.delete(data.request);
  if(data.kind==='error')p.reject(Error(data.error));else p.resolve(data.value);
 };
 worker.onerror=e=>{for(const p of pending.values())p.reject(Error(e.message||'WebLLM worker failed'));pending.clear();close()};
 function call(kind,values){return new Promise((resolve,reject)=>{if(closed){reject(Error('Local model stopped'));return}const request=++next;pending.set(request,{resolve,reject});worker.postMessage({kind,request,...values})})}
 try{await call('init',{id});return {review:(prompt,schema)=>call('review',{prompt,schema}),close}}catch(e){close();throw e}
}
if(typeof module!=='undefined')module.exports={LOCAL_MODELS,createLocalEngine,localSupported};
