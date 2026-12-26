'use strict';
const path=require('node:path'),cp=require('node:child_process');
const repo=path.resolve(__dirname,'..'),author=path.join(repo,'art-source/feedback199');
const args=['--preserve-symlinks','--preserve-symlinks-main',path.join(author,'compose-feedback199.cjs'),'--modules='+author,'--target=D:/CodexBuild/ark-moba-art199/game','--out='+path.join(repo,'reports/feedback199/composition199.json'),...process.argv.slice(2)];
const result=cp.spawnSync(process.execPath,args,{stdio:'inherit',windowsHide:true});
if(result.error)throw result.error;
process.exitCode=result.status??1;
