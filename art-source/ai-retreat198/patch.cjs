'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const A=require('../../tools/add-theresis.cjs');
const BEGIN='/* AI_RETREAT198_CORE_BEGIN */',END='/* AI_RETREAT198_CORE_END */';
const OLD="const base=SYSTEMS.fountain(this.map,p.team);if(p.hp<p.maxHp*.3)p.retreat=true;if(p.hp>p.maxHp*.88)p.retreat=false;";
const HEADER=' ai(p,dt){for(let tries=0;tries<18&&p.points>0;tries++)';
function once(s,n){const i=s.indexOf(n);assert(i>=0&&s.indexOf(n,i+1)<0,'Unique AI anchor '+n.slice(0,70));return i;}
function patchCore(s){if(s.includes(BEGIN)){assert.equal(patchCore(stripCore(s)),s);return s;}
 const start=once(s,HEADER),end=once(s,OLD),prefix=s.slice(start,end);assert(prefix.startsWith(' ai(p,dt){'));
 const next=prefix.replace(' ai(p,dt){',' aiMaintenance198(p){')+'}\n ai(p,dt){this.aiMaintenance198(p);const base=SYSTEMS.fountain(this.map,p.team);';
 s=s.slice(0,start)+next+s.slice(end+OLD.length);
 return s+'\n'+BEGIN+'\n'+fs.readFileSync(path.join(__dirname,'core.js'),'utf8').trim()+'\n'+END+'\n';
}
function stripCore(s){const i=s.indexOf(BEGIN);if(i<0)return s;const end=once(s,END)+END.length;assert.equal(s.slice(end).trim(),'');s=s.slice(0,i);assert(s.endsWith('\n'));s=s.slice(0,-1);
 const start=once(s,' aiMaintenance198(p){for(let tries=0;tries<18&&p.points>0;tries++)'),tail='}\n ai(p,dt){this.aiMaintenance198(p);const base=SYSTEMS.fountain(this.map,p.team);',stop=once(s,tail),prefix=s.slice(start,stop).replace(' aiMaintenance198(p){',' ai(p,dt){');
 return s.slice(0,start)+prefix+OLD+s.slice(stop+tail.length);
}
function patchRuntime(s){const r=A.browserCoreRange(s);return s.slice(0,r.bodyStart)+patchCore(s.slice(r.bodyStart,r.bodyEnd))+s.slice(r.bodyEnd);}
function stripRuntime(s){const r=A.browserCoreRange(s);return s.slice(0,r.bodyStart)+stripCore(s.slice(r.bodyStart,r.bodyEnd))+s.slice(r.bodyEnd);}
module.exports={BEGIN,END,patchCore,stripCore,patchRuntime,stripRuntime};
