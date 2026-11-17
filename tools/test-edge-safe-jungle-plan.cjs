'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const mod=require('../art-source/sample202/edge-jungle-plan-experiment.cjs');
const report=JSON.parse(fs.readFileSync('reports/sanctuary/edge-safe-jungle-plan.json'));
const context={MAP:{id:'sanctuary-forest-185'},window:{}};vm.createContext(context);vm.runInContext(mod.helper+'\nthis.calculate=edgeSafeJungle202;',context);
let tested=0;
for(const [id,spec] of Object.entries(mod.specs)){
 const fallback=[{x:123,z:456}],wall={id,points:structuredClone(spec.points)},actual=context.calculate(wall,fallback);
 assert.equal(JSON.stringify(actual),JSON.stringify(report.walls[id].visualPoints),id+' runtime must use audited points');
 wall.points[0].x+=.00001;assert.equal(context.calculate(wall,fallback),fallback,id+' modified map must fail closed');tested++;
}
assert.equal(tested,report.totals.walls);const fallback=[{x:1,z:2}],first=Object.keys(mod.specs)[0];context.MAP.id='summoners-rift-14-1';assert.equal(context.calculate({id:first,points:mod.specs[first].points},fallback),fallback,'old map must be unchanged');
console.log(JSON.stringify({passed:true,walls:tested,segments:report.totals.segments,changedMapFailsClosed:true,legacyUnchanged:true}));
