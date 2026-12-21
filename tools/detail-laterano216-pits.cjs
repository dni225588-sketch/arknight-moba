'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),{captureDetails}=require('./detail-laterano216.cjs');
const old=process.argv.includes('--prior'),info=JSON.parse(fs.readFileSync(path.join(root,'.local/laterano216',old?'l2.json':'current.json')));
const map=JSON.parse(fs.readFileSync(path.join(root,info.game,'lan-config.json'))).map;
const directory=path.join(root,'reports/laterano216',info.tag,'pits'),cameras=[];
for(const [id,yaw,title] of [['baron',215.5,'大龙坑'],['dragon',36.5,'小龙坑']]){
  const q=map.objectives.find(v=>v.epic163===id);assert(q);
  cameras.push({file:title+'.png',width:2100,height:1400,span:47,target:[q.x,2.3,q.z],elevation:37,yaw},
    {file:title+'-俯视.png',width:1536,height:1536,span:43,target:[q.x,1,q.z],elevation:89.99,yaw:180});
}
captureDetails({info,directory,cameras}).catch(e=>{console.error(e);process.exitCode=1});
