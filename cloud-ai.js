// Optional authenticated cloud pilot. Explicit cloud consent; access key only in page memory.
'use strict';
const CLOUD_MODELS=[
 {id:'@cf/google/gemma-4-26b-a4b-it',name:'Gemma 4 26B (Cloudflare)'},
 {id:'@cf/zai-org/glm-4.7-flash',name:'GLM 4.7 Flash (Cloudflare)'},
 {id:'@cf/openai/gpt-oss-20b',name:'GPT-OSS 20B (Cloudflare)'}
];
const isCloudModel=id=>CLOUD_MODELS.some(m=>m.id===id);
function cloudSettings(){
 const endpoint=document.getElementById('cloudEndpoint')?.value.trim()||'';
 const token=document.getElementById('cloudToken')?.value||'';
 const consent=document.getElementById('cloudConsent')?.checked===true;
 return {endpoint,token,consent};
}
function cloudReady(settings){try{const u=new URL(settings.endpoint);return u.protocol==='https:'&&u.hostname.endsWith('.workers.dev')&&!u.username&&!u.password&&!u.search&&!u.hash&&(u.pathname==='/'||u.pathname==='/review')&&settings.token.length>=32&&settings.consent}catch{return false}}
function createCloudEngine(id,{settings,signal,fetcher=fetch}={}){
 if(!isCloudModel(id)||!cloudReady(settings))throw Error('Cloud pilot requires the verified worker URL, access key and consent.');
 const endpoint=new URL('/review',settings.endpoint).href;
 return {async review(prompt,schema){
  const response=await fetcher(endpoint,{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+settings.token},body:JSON.stringify({model:id,prompt:prompt+'\n\nJSON schema for your answer: '+JSON.stringify(schema),consent:true}),signal,credentials:'omit',cache:'no-store',redirect:'error'});
  const data=await response.json().catch(()=>({}));if(!response.ok){const e=Error(data.error||'Cloud AI unavailable ('+response.status+')');e.status=response.status;throw e}
  if(data.model!==id||typeof data.response!=='string')throw Error('Unexpected cloud response');
  this.lastUsage=data.usage;return data.response;
 },close(){}};
}
function engineSupported(id){return isCloudModel(id)?cloudReady(cloudSettings()):localSupported(id)}
async function createReviewEngine(id,options){return isCloudModel(id)?createCloudEngine(id,{...options,settings:cloudSettings()}):createLocalEngine(id,options)}
if(typeof module!=='undefined')module.exports={CLOUD_MODELS,cloudReady,createCloudEngine};
