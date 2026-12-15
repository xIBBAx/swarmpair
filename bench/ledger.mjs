// Mock billing units: integer micro-USD, explicitly virtual, never an invoice.
export function virtualCost(usage) {
  const {input,cacheRead,output}=usage;
  if (![input,cacheRead,output].every(n=>Number.isSafeInteger(n)&&n>=0) || cacheRead>input) throw Error('Invalid usage');
  return (input-cacheRead)*2+cacheRead+output*5;
}
export class BudgetExceeded extends Error {}
export class Ledger {
  #pending=new Map(); #used=new Set();
  tokens=0; virtualMicroUsd=0;
  constructor(budget){this.budget=budget;}
  reserve(id, upper) {
    if(this.#pending.has(id)||this.#used.has(id)) throw Error('Duplicate request');
    const tokens=upper.input+upper.output, cost=virtualCost(upper);
    const active=[...this.#pending.values()];
    if(this.tokens+tokens+active.reduce((s,a)=>s+a.tokens,0)>this.budget.tokens || this.virtualMicroUsd+cost+active.reduce((s,a)=>s+a.cost,0)>this.budget.virtualMicroUsd) throw new BudgetExceeded('Global slot budget exhausted');
    this.#pending.set(id,{tokens,cost});
  }
  settle(id,usage) {
    const r=this.#pending.get(id);if(!r)throw Error('No active reservation');
    const cost=virtualCost(usage),tokens=usage.input+usage.output;
    this.#pending.delete(id);this.#used.add(id);this.tokens+=tokens;this.virtualMicroUsd+=cost;
    if(tokens>r.tokens||cost>r.cost)throw new BudgetExceeded('Reservation overrun');
    return cost;
  }
  release(id) {if(!this.#pending.delete(id)) throw Error('No active reservation');this.#used.add(id);}
}
