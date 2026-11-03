'use strict';
// Run original author assertions against the installed Match/CORE23 bytes.
// The adapter below changes only test import locations and an exact ordered
// installer proof, never fs reads or the source passed to either game engine.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),Module=require('node:module');
const root=path.resolve(__dirname,'..'),arg=k=>process.argv.find(v=>v.startsWith('--'+k+'='))?.slice(k.length+3),game=path.resolve(arg('game')||path.join(root,'game')),suite=arg('suite');
assert(['heroes','targeting','movement','lobby-server'].includes(suite),'Known original author suite required');
const I=require('../art-source/client199/integrated-online199.cjs'),T=require('../art-source/client199/theme-sync199.cjs'),resolve=Module._resolveFilename;
Module._resolveFilename=function(request,...args){const n=request.replaceAll('\\','/'),prefix='D:/CodexBuild/ark-moba-pr190-ci/';if(n.startsWith(prefix))request=path.join(root,n.slice(prefix.length));return resolve.call(this,request,...args);};
const probePath=require.resolve('../art-source/feedback199/installed-composition-probe.cjs'),original=require(probePath);
require.cache[probePath].exports=(core,runtime)=>{const plain=I.stripRuntime(T.stripRuntime(runtime));assert.equal(T.patchRuntime(I.patchRuntime(plain)),runtime,'Only exact installed client199 decorators may be removed for ordered 199 installer proof');return original(core,plain);};
for(const [k,v]of [['game',game],['repo',root]])if(!arg(k))process.argv.push('--'+k+'='+v);
if(!arg('out')){const out=path.join(root,'reports/ci199/feedback-'+suite+'.json');fs.mkdirSync(path.dirname(out),{recursive:true});process.argv.push('--out='+out);}
if(!process.argv.includes('--installed'))process.argv.push('--installed');
require(path.join(root,'art-source/feedback199/'+suite+'-tests.cjs'));
