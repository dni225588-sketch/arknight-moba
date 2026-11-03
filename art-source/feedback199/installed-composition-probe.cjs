'use strict';
// Module idempotency is defined at its ordered installation stage. Appended
// installers must be removed in reverse order before probing an earlier stage.
const assert=require('node:assert/strict');
const coreOrder=['heroes','targeting','movement'],runtimeOrder=['heroes','targeting','movement','ui','lobby-client','local-theme'];
module.exports=function probe(core,runtime){const modules=Object.fromEntries(runtimeOrder.map(n=>[n,require('./'+n+'.cjs')]));let baseCore=core,baseRuntime=runtime;for(const n of [...coreOrder].reverse())baseCore=modules[n].stripCore(baseCore);for(const n of [...runtimeOrder].reverse())baseRuntime=modules[n].stripRuntime(baseRuntime);let rebuiltCore=baseCore,rebuiltRuntime=baseRuntime;for(const n of coreOrder)rebuiltCore=modules[n].patchCore(rebuiltCore);for(const n of runtimeOrder)rebuiltRuntime=modules[n].patchRuntime(rebuiltRuntime);assert.equal(rebuiltCore,core,'Actual installed full core ordered round-trip');assert.equal(rebuiltRuntime,runtime,'Actual installed full runtime ordered round-trip');return{baseCore,baseRuntime,modules,coreOrder,runtimeOrder};};
