'use strict';
function summarizeRows(rows,fixtures){
 const valid=rows.filter(r=>r.review&&!r.review.stopped);
 let comparable=0,exact=0,errors=0,unknown=0,unknownPreserved=0,known=0;
 for(const f of fixtures){for(const k of ['fit','audience','evidence','angle','format']){const ref=f.reference?.[k];if(Number.isInteger(ref))known++;else if(ref===null)unknown++}
 const r=valid.find(x=>x.id===f.id);if(!r)continue;
 for(const x of r.review.ratings){const ref=f.reference?.[x.key];if(ref===null){if(x.score===null)unknownPreserved++;continue}if(!Number.isInteger(ref)||x.score===null)continue;comparable++;exact+=Number(ref===x.score);errors+=Math.abs(ref-x.score)}
 }
 return {valid:valid.length,total:fixtures.length,comparable,known,exact,mae:comparable?errors/comparable:null,unknownPreserved,unknown,avgSeconds:rows.length?rows.reduce((s,r)=>s+r.seconds,0)/rows.length:null};
}
function validateFixture(data){
 if(!Array.isArray(data?.proposals)||!data.proposals.length||data.proposals.length>100)throw Error('Provide 1–100 proposals');
 const ids=new Set();
 for(const f of data.proposals){if(typeof f.id!=='string'||ids.has(f.id)||typeof f.draft?.abstract!=='string'||!f.draft.abstract.trim())throw Error('Each proposal needs a unique string ID and nonempty draft.abstract');ids.add(f.id);
 if(Object.values(f.draft).some(v=>typeof v!=='string'))throw Error('Draft fields must be strings');
 for(const [k,v] of Object.entries(f.reference||{})){if(!['fit','audience','evidence','angle','format'].includes(k)||!(v===null||Number.isInteger(v)&&v>=0&&v<=3))throw Error('Invalid reference rating')}
 }
 return data.proposals;
}
if(typeof module!=='undefined'){module.exports={summarizeRows,validateFixture};}
if(typeof document!=='undefined'){
 const $=id=>document.getElementById(id);let fixtures=[],controller=null,runs=[],modelInfo=[];
 const candidates=[{id:'chrome',name:'Chrome built-in AI'},...LOCAL_MODELS,...CLOUD_MODELS];
 for(const m of candidates){const l=document.createElement('label'),i=document.createElement('input');i.type='checkbox';i.value=m.id;i.disabled=!engineSupported(m.id);i.checked=engineSupported(m.id)&&m.id===LOCAL_MODELS[0].id;l.append(i,' '+m.name+(i.disabled&&!isCloudModel(m.id)?' — unavailable in this browser':''));$('models').append(l);i.onchange=sync}
 const selected=()=>[...$('models').querySelectorAll('input:checked')].filter(i=>engineSupported(i.value)).map(i=>i.value);
 function sync(){ $('run').disabled=!!controller||!fixtures.length||!$('permission').checked||!selected().length;$('stop').disabled=!controller;$('download').disabled=!runs.length;$('fixture').disabled=!!controller;$('permission').disabled=!!controller;for(const i of $('models').querySelectorAll('input'))i.disabled=!!controller||!engineSupported(i.value);for(const id of ['cloudEndpoint','cloudToken','cloudConsent'])$(id).disabled=!!controller }
 $('permission').onchange=sync;for(const id of ['cloudEndpoint','cloudToken','cloudConsent'])$(id).addEventListener('input',sync);
 $('fixture').onchange=async()=>{try{fixtures=validateFixture(JSON.parse(await $('fixture').files[0].text()));$('fileStatus').textContent=fixtures.length+' cases loaded.'}catch(e){fixtures=[];$('fileStatus').textContent=e.message}runs=[];modelInfo=[];render();sync()};
 function log(s){$('log').textContent+=s+'\n'}
 function render(){ $('results').replaceChildren();for(const m of modelInfo){const r=summarizeRows(runs.filter(x=>x.model===m.id),fixtures),tr=document.createElement('tr');for(const t of [m.name,r.valid+'/'+r.total,r.comparable+'/'+r.known,r.comparable?r.exact+'/'+r.comparable:'—',r.mae===null?'—':r.mae.toFixed(2),r.unknownPreserved+'/'+r.unknown,r.avgSeconds===null?'—':r.avgSeconds.toFixed(1)]){const td=document.createElement('td');td.textContent=t;tr.append(td)}$('results').append(tr)}}
 $('run').onclick=async()=>{if(controller||!fixtures.length||!$('permission').checked)return;const ids=selected();controller=new AbortController();const signal=controller.signal;runs=[];modelInfo=[];$('log').textContent='';sync();
 try{for(const id of ids){if(signal.aborted)break;const m={id,name:candidates.find(x=>x.id===id).name,setupSeconds:null};modelInfo.push(m);let engine,t=performance.now();
 try{$('status').textContent='Loading '+m.name;engine=await createReviewEngine(id,{signal,onProgress:s=>$('status').textContent=m.name+': '+s});m.setupSeconds=(performance.now()-t)/1000;log(m.name+' setup: '+m.setupSeconds.toFixed(1)+'s');
 for(const f of fixtures){if(signal.aborted)break;const row={model:id,id:f.id};t=performance.now();$('status').textContent=m.name+' · '+f.id;
 try{const get=k=>f.draft[k]||'';row.raw=await engine.review(reviewInstruction(makeReviewPrompt(get)),REVIEW_SCHEMA);row.review=validateReview(row.raw,reviewGates(get));row.usage=engine.lastUsage||null}catch(e){row.error=String(e?.message||e);if(isCloudModel(id)&&[401,403,429,503].includes(e.status))controller.abort()}row.seconds=(performance.now()-t)/1000;runs.push(row);log(m.name+' / '+f.id+': '+(row.error|| (row.review.stopped?'policy stop':'valid JSON')));render();sync()
 }
 }catch(e){m.error=String(e?.message||e);log(m.name+' setup failed: '+m.error)}finally{engine?.close();render()}
 }}finally{controller=null;$('status').textContent=signal.aborted?'Stopped — partial results available.':'Finished. Inspect the results; no automatic winner.';sync()}};
 $('stop').onclick=()=>controller?.abort();
 $('download').onclick=()=>{const blob=new Blob([JSON.stringify({version:'0.9',webllmVersion:WEBLLM_VERSION,runAt:new Date().toISOString(),models:modelInfo,fixtureIds:fixtures.map(f=>f.id),summaries:modelInfo.map(m=>({model:m.id,...summarizeRows(runs.filter(x=>x.model===m.id),fixtures)})),runs},null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='cfp-local-benchmark-results.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)};
 sync();
}
