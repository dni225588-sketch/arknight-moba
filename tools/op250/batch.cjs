const {spawn}=require('node:child_process'),fs=require('fs');
const [tag,script='display',concurrency='2',...ids]=process.argv.slice(2);
const jobs=ids.length?ids:['qiubai','hellagur','chongyue','crownslayer'].flatMap(k=>['pc-'+k,'mobile-'+k]);
const path='reports/op250/'+tag+'/';fs.mkdirSync(path,{recursive:true});
async function run(){while(jobs.length){
 const job=jobs.shift(),[device,hero,...args]=job.split('-'),log=path+script+'-'+job+'.log';
 const child=spawn(process.execPath,['tools/op250/'+script+'.cjs',tag,device,hero,...args],{windowsHide:true});
 const stream=fs.createWriteStream(log);child.stdout.pipe(stream,{end:false});child.stderr.pipe(stream,{end:false});
 const code=await new Promise(r=>child.on('close',r));stream.end();
 console.log(job,code);if(code!==0)process.exitCode=1;
}}
Promise.all(Array.from({length:Number(concurrency)},run));
