'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),U=require('../../tools/jian186-patch-utils.cjs');
const BEGIN='/* JIAN193_VISUALS_BEGIN */',END='/* JIAN193_VISUALS_END */';
function data(){return JSON.parse(fs.readFileSync(path.join(__dirname,'native-selected.json'),'utf8'));}
function block(){const db=data();assert(db.effects&&db.tex&&db.meshes);return BEGIN+'\n(function installJianVisuals193(){\nconst JIAN_NATIVE193='+JSON.stringify(db)+';\n'+fs.readFileSync(path.join(__dirname,'effects.js'),'utf8')+'\n})();\n'+END;}
function patchRuntime(source){const next=block();let out;if(source.includes(BEGIN)){const a=U.uniqueIndex(source,BEGIN),b=U.uniqueIndex(source,END)+END.length;assert(b>a&&source.slice(a,b).includes('(function installJianVisuals193(){'));out=source.slice(0,a)+next+source.slice(b);}else{assert(!source.includes(END));const anchor='\ninitClient23();',at=U.uniqueIndex(source,anchor);out=source.slice(0,at)+'\n'+next+'\n'+source.slice(at);}return U.syntax(out,'jian193-visuals-runtime.js');}
function assets(){const db=data(),meta=JSON.parse(fs.readFileSync(path.join(__dirname,'native-assets.json'),'utf8')),wanted=new Set([...Object.values(db.tex),...(db.icons||[])].map(u=>path.basename(u)));const files=meta.files.filter(f=>wanted.has(f.file));assert.equal(new Set(files.map(f=>f.file)).size,wanted.size,'All selected native assets must have provenance');return files.map(f=>({...f,source:path.resolve(__dirname,'../..',f.path)}));}
module.exports={BEGIN,END,block,data,patchRuntime,assets};
