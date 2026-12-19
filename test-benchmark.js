const assert=require('node:assert/strict');
const {summarizeRows,validateFixture}=require('./benchmark.js');
const f=validateFixture(require('./example-benchmark.json'));
const bad={proposals:[f[0],f[0]]};assert.throws(()=>validateFixture(bad));
const r=summarizeRows([{id:f[0].id,seconds:4,review:{ratings:[{key:'fit',score:3},{key:'audience',score:null}]}}],f);
assert.equal(r.valid,1);assert.equal(r.comparable,1);assert.equal(r.known,5);assert.equal(r.mae,1);
assert.equal(summarizeRows([],f).mae,null);
console.log('PASS: fixture validation, reference coverage, errors and MAE');
