'use strict';
const fs=require('fs'),path=require('path'),assert=require('assert/strict');const root=path.resolve(__dirname,'../../..'),source=path.join(root,'art-source/vfx194/melee/ordinary/compile.cjs');let code=fs.readFileSync(source,'utf8');
const once=(a,b)=>{assert.equal(code.split(a).length,2,a);code=code.replace(a,b)};
once("for(const hero of ['chen','ascln','ulpian','zuole','bagpipe','mlynar']){","for(const hero of ['kaltsit']){");once("const legacyRoutes=read('live-ordinary-routes.json'),supersededPaths=[];","const legacyRoutes={rows:[]},supersededPaths=[];");new Function('require','__dirname','module','exports',code)(require,path.join(__dirname,'ordinary'),{exports:{}},{});
