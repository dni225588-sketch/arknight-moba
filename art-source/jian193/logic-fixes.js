'use strict';
const assert=require('node:assert/strict'),U=require('../../tools/jian186-patch-utils.cjs'),{installJian193}=require('./jian-logic.cjs');
const BEGIN='/* JIAN193_LOGIC_BEGIN */',END='/* JIAN193_LOGIC_END */';
function block(){return BEGIN+'\n('+installJian193.toString()+')(Match,SYSTEMS,FOUNTAIN18);\n'+END+'\n';}
function once(s,a,b,label){const old=s.split(a).length-1,next=s.split(b).length-1;assert(old===1&&next===0||old===0&&next===1,label+': incomplete/ambiguous hook');return old?s.replace(a,b):s;}
function hooks(source,label){
 let out=once(source,'P.skill=function(p,i,point){/* THERESIS_SKILL_DISPATCH */',"P.skill=function(p,i,point){/* JIAN193_SKILL_DISPATCH */if(p?.hero==='jian'&&this.jianSkill193)return this.jianSkill193(p,i,point);/* THERESIS_SKILL_DISPATCH */",'Jian193 inner middleware dispatch');
 out=once(out,'const cap = Math.min(5, Math.floor((p.level + 1) / 2));',"const cap = Math.min(5, Math.floor((p.level + 1) / 2)), skillCap193 = Math.min(p.hero==='jian'?6:5, Math.floor((p.level+1)/2));",'Jian193 training skill cap preserves ordinary/passive caps');
 out=once(out,'0, i === 2 ? ult : cap));','0, i === 2 ? ult : skillCap193));','Jian193 training rank/delevel/undo uses the hero-specific cap');
 const r=U.installerRange(out,label);assert(r,'Legacy Jian installer missing');const before=out.slice(r.at,r.end),after=once(before,'if (p?.hero !== HERO || i !== SLOT) return old.skill.apply(this, arguments);','if (this.jianSkill193 || p?.hero !== HERO || i !== SLOT) return old.skill.apply(this, arguments);','Jian186 delegates to installed Jian193 through existing middleware');return out.slice(0,r.at)+after+out.slice(r.end);
}
function patchCore(source){
 source=hooks(source,'JIAN186_HERO');const b=block(),at=source.indexOf(BEGIN);let out;if(at>=0){U.uniqueIndex(source,BEGIN);const end=U.uniqueIndex(source,END)+END.length;assert(end>at);assert.equal(source.slice(at,end),b.trimEnd(),'Unknown Jian193 installer revision');out=source;}else{assert(!source.includes(END),'Orphan Jian193 end');U.uniqueIndex(source,'/* JIAN186_HERO */');out=source+(source.endsWith('\n')?'':'\n')+b;}return U.syntax(out,'jian193-prepared-core.cjs');
}
function patchRuntime(source){
 const A=require('../../tools/add-theresis.cjs'),r=A.browserCoreRange(source),body=hooks(source.slice(r.bodyStart,r.bodyEnd),'JIAN186_CORE');let next=body;
 if(body.includes(BEGIN)){const at=U.uniqueIndex(body,BEGIN),end=U.uniqueIndex(body,END)+END.length;assert.equal(body.slice(at,end),block().trimEnd(),'Unknown Jian193 embedded installer revision');}
 else{assert(!body.includes(END),'Orphan Jian193 embedded end');U.uniqueIndex(body,'/* JIAN186_CORE */');next=body+(body.endsWith('\n')?'':'\n')+block();}
 return U.syntax(source.slice(0,r.bodyStart)+next+source.slice(r.bodyEnd),'jian193-prepared-runtime.js');
}
module.exports={installJian193,BEGIN,END,block,patchCore,patchRuntime,transformCore:patchCore,transformRuntime:patchRuntime};
