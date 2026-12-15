// Separate grader process; no model or external code execution in this offline harness.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {tasks} from './tasks.mjs';
const checks = {
  arithmetic: {add: f => {assert.equal(f(2,3),5); assert.equal(f(-3,1),-2)}, clamp: f => {assert.equal(f(10,0,5),5);assert.equal(f(-2,0,5),0);assert.equal(f(3,0,5),3)}},
  strings: {normalize: f => {assert.equal(f(' HELLO '),'hello');assert.equal(f(''),'')},words: f => {assert.deepEqual(f(' a  b\t c '),['a','b','c']);assert.deepEqual(f('  '),[])}},
  arrays: {unique: f => {assert.deepEqual(f([1,1,2]),[1,2]);assert.deepEqual(f([]),[])},sum: f => {assert.equal(f([1,2,3]),6);assert.equal(f([]),0)}}
};
const [id,path] = process.argv.slice(2);
const patch = JSON.parse(readFileSync(path,'utf8'));
if (!Object.hasOwn(tasks,id) || patch.task !== id || !Array.isArray(patch.changes)) throw Error('invalid patch');
const files = Object.fromEntries(Object.entries(tasks[id].files).map(([name,f])=>[name,f.before]));
const seen = new Set();
for (const change of patch.changes) {
  // Only built-in expressions can be evaluated; no arbitrary patch/user input execution.
  if (!Object.hasOwn(files,change.file) || seen.has(change.file) || change.before !== files[change.file] || change.after !== tasks[id].files[change.file].after) throw Error('invalid or untrusted change');
  seen.add(change.file); files[change.file]=change.after;
}
const results = Object.entries(checks[id]).map(([name, check])=>{
  try { check(Function('return ('+files[name]+')')()); return {name,passed:true}; }
  catch {return {name,passed:false};}
});
process.stdout.write(JSON.stringify({passed:results.every(r=>r.passed),checks:results}));
