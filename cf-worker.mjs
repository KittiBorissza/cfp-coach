// MIT — CFP Coach Workers AI pilot. Deploy only on a verified Workers Free account.
const MODELS=new Set(['@cf/google/gemma-4-26b-a4b-it','@cf/zai-org/glm-4.7-flash','@cf/openai/gpt-oss-20b']);
const MAX_BYTES=24000;
const HEADERS={'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
function json(status,body,origin){return new Response(JSON.stringify(body),{status,headers:{...HEADERS,...(origin?{'Access-Control-Allow-Origin':origin,'Vary':'Origin'}:{})}})}
async function boundedJSON(request){
 const reader=request.body?.getReader();if(!reader)throw Error('Missing body');
 let size=0;const chunks=[];for(;;){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>MAX_BYTES){await reader.cancel();throw Error('Body too large')}chunks.push(value)}
 const out=new Uint8Array(size);let offset=0;for(const c of chunks){out.set(c,offset);offset+=c.length}
 return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(out));
}
function safeEqual(a,b){if(typeof a!=='string'||typeof b!=='string'||a.length!==b.length)return false;let diff=0;for(let i=0;i<a.length;i++)diff|=a.charCodeAt(i)^b.charCodeAt(i);return diff===0}
function extractText(result){
 if(result?.choices?.[0]?.finish_reason==='length')throw Error('Truncated response');
 const text=result?.response??result?.choices?.[0]?.message?.content;
 if(typeof text==='string'&&text.trim())return text;
 if(text&&typeof text==='object')return JSON.stringify(text);
 throw Error('Missing model output');
}
export default {async fetch(request,env){
 const origin=request.headers.get('Origin');
 const allowed=String(env.ALLOWED_ORIGINS||'').split(',').map(s=>s.trim()).filter(Boolean);
 if(!origin||!allowed.includes(origin))return json(403,{error:'Origin not allowed'});
 const url=new URL(request.url);
 if(url.pathname!=='/review')return json(404,{error:'Not found'},origin);
 if(request.method==='OPTIONS')return new Response(null,{status:204,headers:{'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type, Authorization','Access-Control-Max-Age':'600','Vary':'Origin'}});
 if(request.method!=='POST')return json(405,{error:'POST required'},origin);
 // Manual deployment gate, NOT an automatic billing-plan detector. Cloudflare Free is the hard billing boundary.
 if(env.FREE_PLAN_CONFIRMED!=='yes'||!env.AI||!env.RATE_LIMITER||typeof env.PILOT_TOKEN!=='string'||env.PILOT_TOKEN.length<32)return json(503,{error:'Cloud AI disabled: free-plan verification or required bindings missing'},origin);
 const key=request.headers.get('CF-Connecting-IP')||'unknown';
 try{if(!(await env.RATE_LIMITER.limit({key})).success)return json(429,{error:'Rate limit reached; wait one minute'},origin)}catch{return json(503,{error:'Rate limiter unavailable; no inference attempted'},origin)}
 if(!safeEqual(request.headers.get('Authorization')||'','Bearer '+env.PILOT_TOKEN))return json(401,{error:'Pilot access key required'},origin);
 if(!request.headers.get('Content-Type')?.toLowerCase().startsWith('application/json'))return json(415,{error:'JSON required'},origin);
 let body;try{body=await boundedJSON(request)}catch{return json(400,{error:'Invalid or too large JSON request'},origin)}
 if(!body||body.consent!==true||!MODELS.has(body.model)||typeof body.prompt!=='string'||!body.prompt.startsWith('You are an independent CFP reviewer and speaker coach.')||body.prompt.length>18000)return json(400,{error:'Invalid review, model or consent'},origin);
 try{
  const args={messages:[{role:'user',content:body.prompt}],max_tokens:1600,temperature:0,seed:42,stream:false,response_format:{type:'json_object'}};
  const result=await env.AI.run(body.model,args);
  return json(200,{model:body.model,response:extractText(result),usage:result?.usage||null},origin);
 }catch(e){
  const msg=String(e?.message||'');const status=Number(e?.status||e?.statusCode);
  // Never return provider errors containing proposal text; never retry a paid or exhausted model.
  if(status===429||/3036|3040|quota|rate limit|capacity|429/i.test(msg))return json(429,{error:'Cloudflare free quota or capacity exhausted; use local AI or try later'},origin);
  if(status===403||/5035|paid plan|403/i.test(msg))return json(403,{error:'Model unavailable on this account; no paid fallback'},origin);
  return json(502,{error:'Cloud model failed; no automatic retry'},origin);
 }
}};
