'use strict';
// Pure balance adapter. Preserve every E mechanic except the requested rank curve.
const assert=require('node:assert/strict'),U=require('../../tools/jian186-patch-utils.cjs');
const RATIOS=Object.freeze([.30,.35,.40,.45,.50]),PERCENTAGES=Object.freeze([30,35,40,45,50]);
const OLD_RULE='shield:[.18,.21,.24,.27,.50]',NEW_RULE='shield:[.30,.35,.40,.45,.50]';
const OLD_DESC='18/21/24/27/50%最大生命护盾',NEW_DESC='30/35/40/45/50%最大生命护盾';
const OLD_HUD='eShield=[18,21,24,27,50][rank]',NEW_HUD='eShield=[30,35,40,45,50][rank]';
function known(s,a,b,label){if(a===b){U.uniqueIndex(s,a,label);return s;}const before=s.split(a).length-1,after=s.split(b).length-1;assert(before===1&&after===0||before===0&&after===1,label+': expected one complete known old or new anchor');return before?s.replace(a,b):s;}
function bounded(source,label,transform){const a=U.uniqueIndex(source,'/* '+label+'_BEGIN */')+('/* '+label+'_BEGIN */').length,b=U.uniqueIndex(source,'/* '+label+'_END */');assert(b>a,label+' bounds');return source.slice(0,a)+transform(source.slice(a,b))+source.slice(b);}
function rule(source){return known(source,OLD_RULE,NEW_RULE,'Theresis E rank growth');}
function patchCore(source){return U.syntax(bounded(source,'THERESIS_HERO',rule),'theresis-e193-core.cjs');}
function patchHeroJSON(raw){const hero=JSON.parse(raw),e=hero.skills?.[1];assert.equal(hero.key,'theresis');assert.equal(e?.key,'KeyE');const desc=known(e.desc,OLD_DESC,NEW_DESC,'Theresis E static description');const next=known(raw,JSON.stringify(e.desc),JSON.stringify(desc),'Theresis E JSON description');JSON.parse(next);return next;}
function patchConfig(raw){const hs=U.jsonProperty(raw,0,'heroes');assert(hs,'Missing heroes');const h=U.jsonProperty(raw,hs.start,'theresis');assert(h,'Missing Theresis');const next=raw.slice(0,h.start)+patchHeroJSON(raw.slice(h.start,h.end))+raw.slice(h.end);JSON.parse(next);return next;}
function patchVisualAuthor(source){return known(source,OLD_HUD,NEW_HUD,'Theresis E rank HUD');}
function patchRuntime(source){const range=require('../../tools/add-theresis.cjs').browserCoreRange(source),at=U.uniqueIndex(source,'/* THERESIS_HERO_BEGIN */');assert(at>range.bodyStart&&at<range.bodyEnd,'E rules must stay within CORE23');let next=patchCore(source);next=bounded(next,'THERESIS_CLIENT_20261023',s=>{const a=U.uniqueIndex(s,'HEROES.theresis=')+'HEROES.theresis='.length,b=U.uniqueIndex(s,';AVATARS.theresis=');assert(b>a,'Theresis client registration bounds');return s.slice(0,a)+patchHeroJSON(s.slice(a,b))+s.slice(b);});next=bounded(next,'THERESIS_VISUALS_20261023',patchVisualAuthor);return U.syntax(next,'theresis-e193-runtime.js');}
function patchAuthor(source){return U.syntax(known(rule(source),OLD_DESC,NEW_DESC,'Theresis E authored description'),'theresis-e193-author.cjs');}
module.exports={RATIOS,PERCENTAGES,OLD_RULE,NEW_RULE,OLD_DESC,NEW_DESC,OLD_HUD,NEW_HUD,patchCore,patchConfig,patchRuntime,patchAuthor,patchVisualAuthor,patchHeroJSON,transformCore:patchCore,transformConfig:patchConfig,transformRuntime:patchRuntime,transformAuthor:patchAuthor,transformVisuals:patchVisualAuthor,transformVisualAuthor:patchVisualAuthor};
