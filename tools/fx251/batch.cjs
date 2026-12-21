'use strict';
// node tools/fx251/batch.cjs b1 combat-test 2 [pc-qiubai mobile-chongyue ...]
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
process.chdir(path.resolve(__dirname,'../..'));
const [tag,script='combat-test',concurrency='2',...ids]=process.argv.slice(2);
assert(/^b[1-9]\d*$/.test(tag)&&script==='combat-test');
const count=Number(concurrency);
assert(Number.isSafeInteger(count)&&count>0);
const grid=['qiubai','hellagur','chongyue','crownslayer'].flatMap(h=>['pc-'+h,'mobile-'+h]);
const jobs=ids.length?ids:grid.slice();
assert(jobs.every(j=>grid.includes(j))&&new Set(jobs).size===jobs.length);
const dir='reports/fx251/'+tag;
fs.mkdirSync(dir,{recursive:true});
async function run(){
 while(jobs.length){
   const job=jobs.shift(),[device,hero]=job.split('-');
   const log=fs.openSync(path.join(dir,script+'-'+job+'.log'),'a');
   try{
     const child=spawn(process.execPath,['tools/fx251/combat-test.cjs',tag,device,hero],{windowsHide:true,stdio:['ignore',log,log]});
     const code=await new Promise((resolve,reject)=>{child.on('error',reject);child.on('close',resolve)});
     console.log(job,code);
     if(code!==0)process.exitCode=1;
   }catch(error){console.error(job,error.message);process.exitCode=1;}
   finally{fs.closeSync(log);}
 }
}
Promise.all(Array.from({length:Math.min(count,jobs.length)},run)).catch(e=>{console.error(e);process.exitCode=1;});
