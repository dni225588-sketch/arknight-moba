'use strict';
// Pure author-to-runtime HUD adapter. Never replaces a complete hero or FX
// block: only named HUD functions and the isolated shared layout module.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),U=require('./jian186-patch-utils.cjs');
const root=path.resolve(__dirname,'..'),BEGIN='/* MOBILE_STATUS193_BEGIN */',END='/* MOBILE_STATUS193_END */';
const definitions=[
 {label:'THERESIS_VISUALS_20261023',file:'heroes/theresis-client-visuals.block.js',parts:[[' function hud(){','\n function tick(dt){'],[' function placeHud(){','\n function recast(){']]},
 {label:'JIAN193_VISUALS',file:'art-source/jian193/effects.js',parts:[[' function hud(){','\n function snapshot(']]},
 {label:'TEXAS193_VISUALS',file:'art-source/texas193/effects.js',parts:[[' function hud(){','\n function calibrate(']]}
];
function replaceHUD(source,definition){
 const begin='/* '+definition.label+'_BEGIN */',end='/* '+definition.label+'_END */',a=U.uniqueIndex(source,begin),b=U.uniqueIndex(source,end)+end.length;assert(b>a,definition.label+' bounds');
 const author=fs.readFileSync(path.join(root,definition.file),'utf8');let body=source.slice(a,b);
 for(const[start,stop]of definition.parts){const i=U.uniqueIndex(body,start),j=U.uniqueIndex(body,stop),x=U.uniqueIndex(author,start),y=U.uniqueIndex(author,stop);assert(j>i&&y>x,definition.label+' named HUD function bounds');const next=author.slice(x,y);assert(next.includes('__MOBILE_STATUS193'),definition.label+' maintained compact HUD hook');body=body.slice(0,i)+next+body.slice(j);}
 return source.slice(0,a)+body+source.slice(b);
}
function block(){const source=fs.readFileSync(path.join(root,'art-source/mobile-status193/hud.js'),'utf8').trim();assert(source.startsWith(BEGIN)&&source.endsWith(END));return source;}
function patchTheresisRuntime(source){return U.syntax(replaceHUD(source,definitions[0]),'theresis-mobile-status193-runtime.js');}
function patchRuntime(source){
 let out=source;for(const d of definitions)out=replaceHUD(out,d);
 const next=block();if(out.includes(BEGIN)){const a=U.uniqueIndex(out,BEGIN),b=U.uniqueIndex(out,END)+END.length;assert(b>a);out=out.slice(0,a)+next+out.slice(b);}else{assert(!out.includes(END));const at=U.uniqueIndex(out,'/* THERESIS_VISUALS_20261023_BEGIN */');out=out.slice(0,at)+next+'\n'+out.slice(at);}
 return U.syntax(out,'mobile-status193-runtime.js');
}
module.exports={BEGIN,END,block,patchTheresisRuntime,patchRuntime};
