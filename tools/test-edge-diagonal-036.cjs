'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),Module=require('node:module');
const file=path.join(__dirname,'test-edge-diagonal-navigator.cjs');let source=fs.readFileSync(file,'utf8');
const changes=[['sr-wall-035','sr-wall-036'],['edge-diagonal-experiment.cjs','edge-diagonal-036-experiment.cjs'],["new Function('ps','w','Arena160','report',", "new Function('ps','w','Arena160','report','MAP',"],['calc(ps,w,Arena160,report)','calc(ps,w,Arena160,report,map)'],['for(let i=4;i<10;i++)','for(let i=10;i<16;i++)'],['for(let i=5;i<=6;i++)','for(let i=11;i<=12;i++)']];
for(const [a,b] of changes){assert.equal(source.split(a).length,2,a);source=source.replace(a,b);}
const marker='console.log(JSON.stringify({passed:true,realNavigator:true,';assert.equal(source.split(marker).length,2);
const movement=fs.readFileSync(path.join(__dirname,'test-edge-diagonal-move.cjs'),'utf8').split('const extra=`')[1].split('`;')[0].replace('for(const i of [5,30,34])','for(const i of [11,12])');
const overlap=fs.readFileSync(path.join(__dirname,'test-edge-diagonal-overlap.cjs'),'utf8').split('const extra=`')[1].split('`;')[0];
source=source.replace(marker,movement+'\n'+overlap+'\n'+marker);
const m=new Module(file,module);m.filename=file;m.paths=Module._nodeModulePaths(__dirname);m._compile(source,file);
