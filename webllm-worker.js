/* Dedicated inference worker. Loads the pinned library only after opt-in. */
let engine;
self.onmessage=async({data})=>{
 const {kind,request}=data;
 try{
  if(kind==='init'){
   const webllm=await import('https://cdn.jsdelivr.net/npm/@mlc-ai/web-llm@0.2.79/+esm');
   if(!webllm.prebuiltAppConfig.model_list.some(m=>m.model_id===data.id))throw Error('Model not available in pinned WebLLM release');
   engine=await webllm.CreateMLCEngine(data.id,{initProgressCallback:r=>self.postMessage({kind:'progress',text:r.text})});
   self.postMessage({kind:'result',request,value:true});
  }else if(kind==='review'){
   if(!engine)throw Error('Model not initialized');
   const reply=await engine.chat.completions.create({messages:[{role:'user',content:data.prompt}],temperature:0,seed:42,max_tokens:1100,response_format:{type:'json_object',schema:JSON.stringify(data.schema)}});
   const choice=reply.choices[0];
   if(!choice?.message?.content||choice.finish_reason==='length')throw Error('Incomplete model output (context/output limit)');
   self.postMessage({kind:'result',request,value:choice.message.content});
  }
 }catch(e){self.postMessage({kind:'error',request,error:String(e?.message||e)})}
};
