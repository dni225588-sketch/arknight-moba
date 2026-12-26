'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
function patch(raw,{textures,geometry,curves}){
 const old=fs.readFileSync(__dirname+'/../op250/fx-client.js','utf8');
 assert.equal(raw.split(old).length,2,'Unrecognized renderer');
 const overlay=fs.readFileSync(__dirname+'/overlay.js','utf8');
 let edited=old;
 function swap(a,b){
  assert.equal(edited.split(a).length,2,a.slice(0,60));edited=edited.replace(a,()=>b);
 }
 function replaceBlock(a,b,s=''){
  const i=edited.indexOf(a),j=edited.indexOf(b,i+1);assert(i>0&&j>i);
  swap(edited.slice(i,j),s);
 }
 swap('const styles={','const fxBank251='+JSON.stringify({textures,geometry,curves})+';\nconst styles={');
 swap('Object.entries(art[k].fx)','Object.entries(fxBank251.textures[k])');
 swap('img.src=src;images.set(part,img);','pending251.add(part);img.onload=()=>pending251.delete(part);img.onerror=()=>{pending251.delete(part);missing251.add(part)};img.src=src;images.set(part,img);');
 swap('function reset(){','function reset(){counts251={};fog251.clear();');
 replaceBlock('function img(key,','function stroke(');
 replaceBlock('function smoke(r){','function persistent(u){');
 replaceBlock('function draw(a,t){','function paint(){',overlay+'\n');
 swap("lance(l,w,p);img('dilie_46',l*.5,0,l,1.1,0,.75,1);","frost251(l,Math.max(.72,w*3.7),p);");
 swap('img(k,0,-s*.45','stamp251(k,0,-s*.45');
 swap("img('char_chyue_huan'","stamp251('char_chyue_huan'");
 swap('for(const r of fields)smoke(r);','fog251.clear();for(const r of fields)smoke(r);');
 swap('status:()=>({native:{','status:()=>({vfx251:{draws:{...counts251},missing:[...missing251],pending:pending251.size,active:effects.length},native:{');
 const next=raw.replace(old,()=>edited);assert.equal(next.replace(edited,()=>old),raw);
 return next;
}
module.exports={patch};
