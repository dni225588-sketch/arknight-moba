'use strict';
const fs=require('fs'),assert=require('assert/strict');
exports.patch=function(rt) {
 const paint='window.__DUKE234_VISUAL?.paint();',install='window.__EXPANSION.ready=true;scoreInit();';
 for(const t of [paint,install])assert(rt.indexOf(t)>0&&rt.indexOf(t)===rt.lastIndexOf(t));
 const code='\n/* OP250_FX */\n'+fs.readFileSync(__dirname+'/fx-client.js','utf8')+'\n',hook='window.__OP250_FX?.paint();';
 const out=rt.replace(paint,()=>paint+hook).replace(install,()=>code+install);
 assert(out.replace(code,'').replace(hook,'')===rt);
 return out;
};
