'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const sourceFile=path.resolve(__dirname,'../talulah202/native-source/particles/native-data.json'),bytes=fs.readFileSync(sourceFile),db=JSON.parse(bytes),entries=[];
const curve=c=>{const rows=c?.m_Curve||[];assert(rows.every(r=>r.weightedMode===0),'Weighted curve requires a different integrator');return{t:rows.map(r=>r.time),v:rows.map(r=>r.value),in:rows.map(r=>r.inSlope),out:rows.map(r=>r.outSlope)};};
const value=c=>({state:c.minMaxState,min:c.minScalar,max:c.scalar,curve:curve(c.maxCurve),minCurve:curve(c.minCurve)});
for(const effect of ['oxi_skill_01_start_01','oxi_skill_01_hit_01'])for(const row of db.effects[effect]){
 const raw=row.nativeRawPS194.ClampVelocityModule;if(!raw.enabled)continue;
 assert(row.enabled.limit&&!raw.separateAxis&&!raw.inWorldSpace&&raw.drag.scalar===0&&raw.dampen>0&&raw.dampen<=1,'Only source-supported local magnitude damping may use the existing172 integrator');
 entries.push({effect,path:row.path,particlePathID:row.native.particlePathID,rawObjectSHA256:row.native.rawObjectSHA256,limit:{dampen:raw.dampen,separate:false,space:0,drag:value(raw.drag),mag:value(raw.magnitude)}});
}
assert.equal(entries.length,8);const out={source:'art-source/talulah202/native-source/particles/native-data.json',sourceSHA256:crypto.createHash('sha256').update(bytes).digest('hex'),policy:'Exact original ClampVelocity dampen and unweighted magnitude Hermite curves; reuse existing172 bounded-time integration. No changed emission, initial speed, lifetime, particle count, random distribution or source transforms.',entries};
fs.writeFileSync(path.join(__dirname,'talulah-q-motion-source.json'),JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify({source:out.source,sourceSHA256:out.sourceSHA256,layers:entries.length}));
