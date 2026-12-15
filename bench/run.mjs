import {createHash,randomUUID} from 'node:crypto';
import {readFileSync,writeFileSync,mkdirSync,appendFileSync,renameSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {spawnSync} from 'node:child_process';
import {performance} from 'node:perf_hooks';
import {fileURLToPath} from 'node:url';
import {tasks} from './fixtures/tasks.mjs';
import {validateManifest} from './contracts/validate.mjs';
import {Ledger,BudgetExceeded} from './ledger.mjs';
const base=fileURLToPath(new URL('.',import.meta.url));
export const hash = v => createHash('sha256').update(typeof v==='string'?v:JSON.stringify(v)).digest('hex');
export const stringify = v => JSON.stringify(v,null,2)+'\n';
export function writeJson(path,value){const tmp=path+'.tmp';writeFileSync(tmp,stringify(value));renameSync(tmp,path);}
export function plan(manifest) {
  const m=validateManifest(manifest);const slots=[];
  for (const task of m.tasks) for(let repeat=0;repeat<m.repeats;repeat++) for(const arm of m.arms) slots.push({id:task+'-'+arm+'-'+repeat,task,arm,repeat});
  // Stable randomized order, so no arm is always executed first.
  let seed=m.seed>>>0; for(let i=slots.length-1;i>0;i--){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const j=seed%(i+1);[slots[i],slots[j]]=[slots[j],slots[i]];}
  return slots;
}
export function evaluate(task,path,timeoutMs=10000){
  const p=spawnSync(process.execPath,[join(base,'fixtures/evaluate.mjs'),task,path],{encoding:'utf8',timeout:timeoutMs,maxBuffer:65536,env:{PATH:process.env.PATH??''}});
  if(p.error||p.status!==0)throw Error('Evaluator failed: '+(p.error?.code??p.status));
  return JSON.parse(p.stdout);
}
export async function run(manifest,root) {
  const slots=plan(manifest),runId='mock-'+randomUUID();const dir=join(root,runId);mkdirSync(dir,{recursive:true});
  const codeFiles=['run.mjs','verify.mjs','cli.mjs','ledger.mjs','contracts/validate.mjs','contracts/manifest.schema.json','fixtures/tasks.mjs','fixtures/evaluate.mjs'];
  const provenance={manifestHash:hash(manifest),codeHashes:Object.fromEntries(codeFiles.map(f=>[f,hash(readFileSync(join(base,f),'utf8'))])),node:process.version,platform:process.platform,arch:process.arch};
  writeJson(join(dir,'manifest.json'),{runId,manifest,provenance,slots});const results=[];
  for(const slot of slots){
    const folder=join(dir,slot.id);mkdirSync(folder);const clock=performance.now();let seq=0;const ledger=new Ledger(manifest.budget);const changes=[];let status='infrastructure_error',grade=null,patchHash=null;let toolCalls=0;
    const event=(type,fields={})=>appendFileSync(join(folder,'events.jsonl'),JSON.stringify({schemaVersion:1,runId,slotId:slot.id,seq:++seq,type,timestampUtc:new Date().toISOString(),elapsedMs:performance.now()-clock,...fields})+'\n');
    event('slot.started');
    const call=async(agent,parent,files)=>{
      if(performance.now()-clock>=manifest.budget.timeoutMs)throw Error('Deadline exceeded');
      const request=agent+'-1',usage={input:80+20*files.length,cacheRead:20,output:20+15*files.length};
      ledger.reserve(request,{...usage,cacheRead:0});event('inference.started',{agent,parent,request,evidence:'mock'});
      await Promise.resolve(); // yields so parallel worker reservations overlap
      const cost=ledger.settle(request,usage);event('inference.finished',{agent,parent,request,usage,virtualMicroUsd:cost,evidence:'mock'});
      return files.map(file=>({file,...tasks[slot.task].files[file]}));
    };
    try{
      const names=Object.keys(tasks[slot.task].files);
      if(slot.arm==='solo')changes.push(...await call('solo',null,names));
      else {
        await call('planner',null,[]);event('handoff',{from:'planner',to:slot.arm==='pair'?['worker']:['worker-1','worker-2']});
        if(slot.arm==='pair')changes.push(...await call('worker','planner',names));
        else {
          const settled=await Promise.allSettled(names.map((file,i)=>call('worker-'+(i+1),'planner',[file])));
          const rejected=settled.find(r=>r.status==='rejected');if(rejected)throw rejected.reason;
          for(const r of settled)changes.push(...r.value);
        }
        await call('planner-review','planner',[]);
      }
      const patch={schemaVersion:1,task:slot.task,changes};const patchPath=join(folder,'patch.json');writeJson(patchPath,patch);patchHash=hash(patch);event('patch.sealed',{patchHash});
      const remaining=Math.floor(manifest.budget.timeoutMs-(performance.now()-clock));if(remaining<=0)throw Error('Deadline exceeded');
      toolCalls++;event('evaluation.started');grade=evaluate(slot.task,patchPath,remaining);writeJson(join(folder,'grade.json'),grade);event('evaluation.finished',{passed:grade.passed});status=grade.passed?'resolved':'failed_tests';
    }catch(e){status=e instanceof BudgetExceeded?'budget_exhausted':String(e.message).includes('Deadline')||String(e.message).includes('ETIMEDOUT')?'timeout':'infrastructure_error';event('slot.error',{reason:String(e.message)});}
    const record={...slot,status,language:tasks[slot.task].language,category:tasks[slot.task].category,patchHash,checks:grade?.checks??null,tokens:ledger.tokens,virtualMicroUsd:ledger.virtualMicroUsd,actualApiUsd:0,toolCalls,elapsedMs:performance.now()-clock};
    event('slot.finished',{status});writeJson(join(folder,'result.json'),record);results.push(record);
  }
  writeJson(join(dir,'results.json'),{schemaVersion:1,runId,evidence:'mock',provenance,manifest,results});return dir;
}
export function summarize(report){
  validateManifest(report.manifest);const slots=plan(report.manifest);if(report.evidence!=='mock'||report.schemaVersion!==1||!Array.isArray(report.results)||report.results.length!==slots.length)throw Error('Incomplete or unsupported report');
  if(report.provenance?.manifestHash!==hash(report.manifest)||typeof report.runId!=='string'||!/^mock-[0-9a-f-]+$/.test(report.runId))throw Error('Invalid report provenance');
  const expected=new Map(slots.map(s=>[s.id,s]));
  for(const r of report.results){const slot=expected.get(r.id);if(!slot||r.arm!==slot.arm||r.task!==slot.task||r.repeat!==slot.repeat||!['resolved','failed_tests','budget_exhausted','timeout','infrastructure_error'].includes(r.status)||r.actualApiUsd!==0||![r.tokens,r.virtualMicroUsd,r.toolCalls].every(n=>Number.isSafeInteger(n)&&n>=0)||!Number.isFinite(r.elapsedMs)||r.elapsedMs<0)throw Error('Invalid slot result');if(r.status==='resolved'&&(!r.patchHash||!Array.isArray(r.checks)||!r.checks.length||r.checks.some(c=>c.passed!==true)))throw Error('Invalid resolved outcome');expected.delete(r.id);}
  if(expected.size)throw Error('Missing slots');
  return {schemaVersion:1,evidence:'mock',suite:report.manifest.suite,runId:report.runId,manifestHash:report.provenance.manifestHash,actualApiUsd:0,arms:report.manifest.arms.map(arm=>{const r=report.results.filter(x=>x.arm===arm);return {arm,scheduled:r.length,completed:r.filter(x=>x.status==='resolved'||x.status==='failed_tests').length,fixtureChecksPassed:r.filter(x=>x.status==='resolved').length,failures:r.filter(x=>x.status!=='resolved').length};})};
}
