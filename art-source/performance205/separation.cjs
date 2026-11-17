'use strict';
// Opt-in PERF-003 experiment: preserve pair/pass order and exact near-pair math.
// Missing Jian state must retain phasing calls, which lazily create that state.
const assert=require('node:assert/strict'),vm=require('node:vm');
const BEGIN='/* PERF205_SEPARATION_AABB_BEGIN */',END='/* PERF205_SEPARATION_AABB_END */';
const ROWS="   const rows=m.units.filter(solid).sort((a,b)=>String(a.id).localeCompare(String(b.id)));";
const LOOP='   for(let pass=0;pass<8;pass++)for(let i=0;i<rows.length;i++)for(let j=i+1;j<rows.length;j++){';
const KINDS="a.kind==='minion'&&b.kind==='minion'||a.kind==='hero'&&b.kind==='hero'||a.kind==='hero'&&b.kind==='minion'||a.kind==='minion'&&b.kind==='hero'";
const OLD=ROWS+'\n'+LOOP+'\n    const a=rows[i],b=rows[j];if('+KINDS+'||phasing(m,a)||phasing(m,b))continue;';
const NEW=BEGIN+'\n'+ROWS+'\n   const broad=rows.every(u=>(u.kind!=="hero"||u.hero!=="jian"||!!u.jian186?.j193)&&Number.isFinite(u.x)&&Number.isFinite(u.z)&&Math.abs(u.x)<=1e6&&Math.abs(u.z)<=1e6&&Number.isFinite(radius(u))&&radius(u)<=1e6);\n'+LOOP+'\n    const a=rows[i],b=rows[j];if('+KINDS+')continue;\n    if(broad){const reach=radius(a)+radius(b);if(a.x-b.x>=reach||b.x-a.x>=reach||a.z-b.z>=reach||b.z-a.z>=reach)continue;}\n    if(phasing(m,a)||phasing(m,b))continue;\n'+END;
const one=(s,t,label)=>assert.equal(s.split(t).length,2,'Unique '+label);
const variants=[0,1].flatMap(remove=>['\n','\r\n'].map(nl=>({old:OLD.split('\n').map(l=>remove&&l.startsWith(' ')?l.slice(1):l).join(nl),next:NEW.split('\n').map(l=>remove&&l.startsWith(' ')?l.slice(1):l).join(nl)})));
function patch(source){const base=stripWithNewline(source),rows=variants.filter(v=>base.includes(v.old));assert.equal(rows.length,1,'One original separation source required');const{old,next}=rows[0];one(base,old,'separation loop');const out=base.replace(old,next);new vm.Script(out,{filename:'separation205.js'});assert.equal(stripWithNewline(out),base);return out;}
function stripWithNewline(source){if(!source.includes(BEGIN)){assert(!source.includes(END),'Orphan separation marker');return source;}const rows=variants.filter(v=>source.includes(v.next));assert.equal(rows.length,1,'One unchanged separation patch required');const{old,next}=rows[0];one(source,next,'unchanged separation patch');return source.replace(next,old);}
module.exports={BEGIN,END,OLD,NEW,patchRuntime:patch,stripRuntime:stripWithNewline,patchCore:patch,stripCore:stripWithNewline};
