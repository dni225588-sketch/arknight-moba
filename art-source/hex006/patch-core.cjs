'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),A=require('../../tools/add-theresis.cjs');
const {installHex206}=require('./core.cjs'),{installHexCombat206}=require('./combat.cjs');
const BEGIN='/* HEX206_CORE_BEGIN */',END='/* HEX206_CORE_END */',CTOR='this.assignRoles38();',LETHAL="if(u.team==='N')u.target=p.id;";
const ctorPatch='this.assignRoles38();this.hexInit206(options);/* HEX206_INITIALIZE */',lethalPatch='this.hexLethal206?.(p,u);/* HEX206_LETHAL */'+LETHAL;
const block=spec=>'\n'+BEGIN+'\n('+installHex206.toString()+')(Match,'+JSON.stringify(spec)+');\n('+installHexCombat206.toString()+')(Match,{});\n'+END+'\n';
function once(s,a,b){assert.equal(s.split(a).length,2,'Hex206 core source anchor');return s.replace(a,b);}
function patchCore(source,spec){assert(!source.includes(BEGIN));const constructors=[...source.matchAll(/this\.assignRoles38\(\);\r?\n \}/g)];assert.equal(constructors.length,1,'Unique constructor ending in both LF server and CRLF embedded source');const end=constructors[0][0],out=once(once(source,end,end.replace(CTOR,ctorPatch)),LETHAL,lethalPatch)+block(spec);new vm.Script(out);assert.equal(stripCore(out,spec),source);return out;}
function stripCore(source,spec){if(!source.includes(BEGIN))return source;let s=once(source,block(spec),'');s=once(s,lethalPatch,LETHAL);return once(s,ctorPatch,CTOR);}
function patchRuntime(source,spec){const r=A.browserCoreRange(source);return source.slice(0,r.bodyStart)+patchCore(source.slice(r.bodyStart,r.bodyEnd),spec)+source.slice(r.bodyEnd);}
function stripRuntime(source,spec){const r=A.browserCoreRange(source);return source.slice(0,r.bodyStart)+stripCore(source.slice(r.bodyStart,r.bodyEnd),spec)+source.slice(r.bodyEnd);}
module.exports={patchCore,stripCore,patchRuntime,stripRuntime,block};
