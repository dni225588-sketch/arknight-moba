'use strict';
// The cropped native portrait is tall (505 x 1003). Deployment uses its own
// focal table; BP's portraitPosition cannot correct the loading-card crop.
// Keep the head/horns above the chest crop, without changing shared card CSS.
const assert=require('node:assert/strict');
const begin='/* THERESIS_DEPLOYMENT192_BEGIN */',end='/* THERESIS_DEPLOYMENT192_END */';
const focal=Object.freeze([72,0,1.4]);
const marker=begin+'\nDEPLOY_FOCAL164.theresis=[72,0,1.4];\n'+end;
const anchor="DRAFT_PRESENTATION149V.heroes.theresis={portrait:THERESIS_CLIENT_ASSETS.portrait,portraitPosition:'center 16%',portraitOpacity:.55,elite:2};";
function transformAuthor(input){
 const lf=input.includes('\r\n')?'\r\n':'\n',text=input.replace(/\r\n/g,'\n');
 assert.equal(text.split(anchor).length,2,'Exactly one native Theresis portrait registration');
 if(text.includes(begin)){
  assert.equal(text.split(begin).length,2,'Exactly one Theresis deployment fix');
  assert.equal(text.split(end).length,2,'Exactly one complete Theresis deployment fix');
  assert(text.includes(anchor+'\n'+marker),'Unknown or detached deployment portrait override');
  return input;
 }
 assert(!text.includes(end),'Incomplete deployment portrait override');
 assert(!/DEPLOY_FOCAL164\.theresis\s*=/.test(text),'Unexpected existing Theresis deployment crop');
 return text.replace(anchor,anchor+'\n'+marker).replace(/\n/g,lf);
}
function transformRuntime(input){
 const b='/* THERESIS_VISUALS_20261023_BEGIN */',e='/* THERESIS_VISUALS_20261023_END */',i=input.indexOf(b),j=input.indexOf(e,i);
 assert(i>=0&&j>i,'Native Theresis visual block bounds');
 assert.equal(input.split(b).length,2,'Exactly one visual block');
 const stop=j+e.length;
 return input.slice(0,i)+transformAuthor(input.slice(i,stop))+input.slice(stop);
}
module.exports={transformAuthor,transformRuntime,focal,begin,end};
