// Node-only deterministic tests, no network and no real proposals.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(__dirname+'/index.html','utf8');
const script=html.match(/<script>\n([\s\S]*?)<\/script>/)[1];
const check=script.slice(script.indexOf('const ruleKeys='),script.indexOf('function draftFromForm()'));
const ctx={URL};vm.createContext(ctx);vm.runInContext(check,ctx);
function test(expression){assert.equal(vm.runInContext(expression,ctx),true)}
test("preflight({abstract:'abc',abstractLimit:'1'})[0].status==='unknown'");
test("preflight({ruleSource:'javascript:alert(1)',abstract:'abc',abstractLimit:'1'})[0].status==='unknown'");
test("preflight({ruleSource:'https://example.org/cfp',format:'Talk',ruleFormats:'Workshop',duration:'25',minMinutes:'45',maxMinutes:'60',abstract:'ABC😀',abstractLimit:'3',ruleRequired:'bio'}).filter(x=>x.status==='conflict').length===4");
test("preflight({ruleSource:'https://example.org/cfp',abstract:'ABC😀',abstractLimit:'4'}).find(x=>x.field==='abstract').status==='pass'");
test("coachChecklist({}).length===3");
test("preflight({ruleSource:'https://example.org/cfp',duration:'30',minMinutes:'50',maxMinutes:'40'}).find(x=>x.field==='Duration').status==='unknown'");
console.log('PASS: source gate, rules, Unicode counts, conflicts, three-step checklist');
