import {readFileSync,mkdirSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {run,plan,writeJson} from './run.mjs';
import {verifyRun} from './verify.mjs';
const [cmd,...args]=process.argv.slice(2);
const read=p=>JSON.parse(readFileSync(p,'utf8'));
try {
  if(cmd==='plan'&&args.length===1){console.log(JSON.stringify(plan(read(args[0])),null,2));}
  else if(cmd==='run'&&args.length===2&&args[1]==='--mock'){console.log(await run(read(args[0]),resolve('bench/runs')));}
  else if(cmd==='verify'&&args.length===1){const {replayed}=verifyRun(resolve(args[0]));console.log('Replayed '+replayed+' sealed, graded patches');}
  else if(cmd==='export'&&args.length===2){const {summary}=verifyRun(resolve(args[0]));const target=resolve(args[1]);mkdirSync(resolve(target,'..'),{recursive:true});writeJson(target,summary);console.log(target);}
  else throw Error('Usage: plan MANIFEST | run MANIFEST --mock | verify RUN_DIR | export RUN_DIR OUTPUT.json (offline only)');
}catch(e){console.error(e.message);process.exitCode=1;}
