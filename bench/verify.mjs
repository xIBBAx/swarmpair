import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {hash, evaluate, summarize, plan} from './run.mjs';
import {virtualCost} from './ledger.mjs';

const read = path => JSON.parse(readFileSync(path, 'utf8'));
const same = (a,b) => JSON.stringify(a) === JSON.stringify(b);
export function verifyRun(directory) {
  const report = read(join(directory, 'results.json'));
  const summary = summarize(report);
  const manifest = read(join(directory, 'manifest.json'));
  if (manifest.runId !== report.runId || !same(manifest.manifest, report.manifest) ||
      !same(manifest.provenance, report.provenance) || !same(manifest.slots, plan(report.manifest)))
    throw Error('Manifest/report mismatch');
  let replayed = 0;
  for (const slot of report.results) {
    const folder = join(directory, slot.id);
    if (!same(slot, read(join(folder, 'result.json')))) throw Error('Slot result mismatch');
    const events = readFileSync(join(folder, 'events.jsonl'), 'utf8').trim().split('\n').map(JSON.parse);
    if (events.some((e,i) => e.seq !== i+1 || e.slotId !== slot.id || e.runId !== report.runId) ||
        events[0]?.type !== 'slot.started' || events.at(-1)?.type !== 'slot.finished' ||
        events.at(-1)?.status !== slot.status) throw Error('Invalid event sequence');
    const starts = new Set(), finishes = new Set();
    let tokens=0, cost=0;
    for (const e of events) {
      if (e.type === 'inference.started') {
        if (starts.has(e.request)) throw Error('Duplicate inference start');
        starts.add(e.request);
      }
      if (e.type === 'inference.finished') {
        if (!starts.has(e.request) || finishes.has(e.request) || e.evidence !== 'mock' || virtualCost(e.usage) !== e.virtualMicroUsd) throw Error('Invalid inference ledger');
        finishes.add(e.request);
        tokens += e.usage.input + e.usage.output;
        cost += e.virtualMicroUsd;
      }
    }
    if (tokens !== slot.tokens || cost !== slot.virtualMicroUsd || starts.size !== finishes.size) throw Error('Usage ledger mismatch');
    if (slot.patchHash) {
      const path = join(folder,'patch.json');
      if (hash(read(path)) !== slot.patchHash) throw Error('Patch checksum mismatch');
      if (slot.checks) {
        const grade = evaluate(slot.task,path);
        if (!same(grade,read(join(folder,'grade.json'))) || !same(grade.checks,slot.checks) ||
            (slot.status==='resolved')!==grade.passed) throw Error('Replay mismatch');
        replayed++;
      }
    } else if (slot.checks) throw Error('Grade without sealed patch');
  }
  return {summary,replayed};
}
