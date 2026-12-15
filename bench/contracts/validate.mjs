import {tasks} from '../fixtures/tasks.mjs';
export const arms = ['solo','pair','swarm'];
const fail = msg => {throw new Error(msg)};
const exact = (v,keys) => v && typeof v==='object' && !Array.isArray(v) && Object.keys(v).length===keys.length && keys.every(k=>Object.hasOwn(v,k));
const integer = (n,min,max) => Number.isSafeInteger(n)&&n>=min&&n<=max;
const list = (v,allowed) => Array.isArray(v)&&v.length>0&&new Set(v).size===v.length&&v.every(x=>allowed.includes(x));
export function validateManifest(m) {
  if (!exact(m,['schemaVersion','suite','evidence','tasks','arms','repeats','seed','budget']) || m.schemaVersion!==1 || m.suite!=='builtin-smoke-v1' || m.evidence!=='mock') fail('Only the built-in offline mock manifest v1 is supported');
  if (!list(m.tasks,Object.keys(tasks)) || !list(m.arms,arms) || !integer(m.repeats,1,10) || !integer(m.seed,0,4294967295)) fail('Invalid task, arm, repeat or seed');
  const b=m.budget;
  if (!exact(b,['tokens','virtualMicroUsd','timeoutMs']) || !integer(b.tokens,1,1000000) || !integer(b.virtualMicroUsd,1,1000000000) || !integer(b.timeoutMs,100,60000)) fail('Invalid budget');
  return m;
}
