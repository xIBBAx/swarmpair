import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {Ledger,virtualCost,BudgetExceeded} from '../ledger.mjs';
import {plan,run,evaluate,summarize,hash} from '../run.mjs';
import {verifyRun} from '../verify.mjs';
const manifest=JSON.parse(readFileSync(new URL('../fixtures/smoke.json',import.meta.url),'utf8'));
const read=p=>JSON.parse(readFileSync(p,'utf8'));
test('manifest validates closed mock-only scope and deterministic schedule',()=>{
  assert.deepEqual(plan(manifest),plan(manifest));
  assert.equal(new Set(plan(manifest).map(x=>x.id)).size,18);
  for(const bad of [{...manifest,evidence:'live'},{...manifest,tasks:['../../etc/passwd']},{...manifest,tasks:['constructor']},{...manifest,arms:['solo','solo']},{...manifest,extra:1},{...manifest,seed:-1}]) assert.throws(()=>plan(bad));
});
test('virtual billing excludes cached input from uncached bucket',()=>{
  assert.equal(virtualCost({input:100,cacheRead:20,output:10}),230);
  for(const usage of [{input:10,cacheRead:20,output:1},{input:NaN,cacheRead:0,output:1},{input:1,cacheRead:0,output:-1}]) assert.throws(()=>virtualCost(usage));
});
test('global reservations block concurrent budget oversubscription',()=>{
  const l=new Ledger({tokens:200,virtualMicroUsd:500});
  const upper={input:100,cacheRead:0,output:20};l.reserve('a',upper);
  assert.throws(()=>l.reserve('b',upper),BudgetExceeded);
  assert.equal(l.settle('a',{input:70,cacheRead:20,output:10}),170);
  l.reserve('b',upper);l.release('b');assert.throws(()=>l.reserve('b',upper));
  assert.equal(l.tokens,80);assert.equal(l.virtualMicroUsd,170);assert.throws(()=>l.settle('a',upper));
});
test('actual usage overrun is recorded rather than erased',()=>{
  const l=new Ledger({tokens:100,virtualMicroUsd:1000});l.reserve('a',{input:10,cacheRead:0,output:0});
  assert.throws(()=>l.settle('a',{input:20,cacheRead:0,output:0}),BudgetExceeded);assert.equal(l.tokens,20);
});
test('offline fixture run, patch replay, event order and strict aggregation',async t=>{
  const root=mkdtempSync(join(tmpdir(),'swarmpair-'));t.after(()=>rmSync(root,{recursive:true,force:true}));
  const dir=await run({...manifest,repeats:1},root);
  const report=read(join(dir,'results.json'));assert.equal(report.results.length,9);
  for(const r of report.results){
    assert.equal(r.status,'resolved');assert.equal(r.actualApiUsd,0);
    const path=join(dir,r.id,'patch.json');assert.equal(hash(read(path)),r.patchHash);assert.deepEqual(evaluate(r.task,path).checks,r.checks);
    const events=readFileSync(join(dir,r.id,'events.jsonl'),'utf8').trim().split('\n').map(JSON.parse);
    assert.deepEqual(events.map(e=>e.seq),events.map((_,i)=>i+1));assert.equal(events.at(-1).type,'slot.finished');
    assert.equal(events.filter(e=>e.type==='inference.finished').reduce((s,e)=>s+e.usage.input+e.usage.output,0),r.tokens);
  }
  assert.equal(verifyRun(dir).replayed,9);
  const summary=summarize(report);assert.equal(summary.actualApiUsd,0);assert.ok(summary.arms.every(a=>a.scheduled===3&&a.fixtureChecksPassed===3));
  assert.throws(()=>summarize({...report,results:report.results.slice(1)}));
  const duplicate=[...report.results];duplicate[1]=duplicate[0];assert.throws(()=>summarize({...report,results:duplicate}));
  const patch=join(dir,'invalid.json');writeFileSync(patch,JSON.stringify({task:'arithmetic',changes:[{file:'add',before:'(a,b) => a-b',after:'()=>process.exit(1)'}]}));assert.throws(()=>evaluate('arithmetic',patch));
  writeFileSync(patch,JSON.stringify({task:'arithmetic',changes:[]}));assert.equal(evaluate('arithmetic',patch).passed,false);
  const path=join(dir,report.results[0].id,'patch.json');writeFileSync(path,'{}');assert.throws(()=>verifyRun(dir),/checksum/);
});
test('budget failures remain in planned denominator',async t=>{
  const root=mkdtempSync(join(tmpdir(),'swarmpair-'));t.after(()=>rmSync(root,{recursive:true,force:true}));
  const dir=await run({...manifest,tasks:['arithmetic'],repeats:1,budget:{...manifest.budget,tokens:1}},root);
  const report=read(join(dir,'results.json'));assert.ok(report.results.every(r=>r.status==='budget_exhausted'));
  assert.ok(summarize(report).arms.every(a=>a.scheduled===1&&a.failures===1&&a.fixtureChecksPassed===0));
});
