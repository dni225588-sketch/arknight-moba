'use strict';
// Replace only the existing Theresis WebAudio adapter. No core/protocol changes.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto');
const ROOT=path.resolve(__dirname,'../..'),BASE=require('../../tools/patch-theresis-audio.cjs');
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
function metadata(){
 const prior=BASE.readAudioMeta(),extra=JSON.parse(fs.readFileSync(path.join(__dirname,'attack-audio-assets.json'),'utf8'));
 return{...prior,version:193,clips:{...prior.clips,...extra.clips},unavailable:{...prior.unavailable,basicOrQWindupAndLaunch:'Playable enemy1276 has no independent basic/Q START mapping. Basic attacks now intentionally adapt the original enemy2081 Theresis combat.0 swing/contact pair; Q launch mapping remains unchanged.'},attack193:{sourceSignalTableSHA256:extra.sourceSignalTableSHA256,originalPCM:true,nativeCutWindupFraction:.45,bodyOnly:true}};
}
function block(){const s=fs.readFileSync(path.join(__dirname,'attack-audio-client.js'),'utf8').trim();if(s.split('__THERESIS_AUDIO_META__').length!==2)throw Error('Audio193 metadata placeholder');return s.replace('__THERESIS_AUDIO_META__',()=>JSON.stringify(metadata()));}
function patchRuntime(source){
 const start=source.indexOf(BASE.BEGIN),end=source.indexOf(BASE.END,start);
 if(start<0||end<start||source.indexOf(BASE.BEGIN,start+1)>=0||source.indexOf(BASE.END,end+1)>=0)throw Error('Audio193 existing block anchor missing/duplicate');
 const out=source.slice(0,start)+block()+source.slice(end+BASE.END.length);new vm.Script(out,{filename:'theresis-attack-audio193-runtime.js'});return out;
}
function assets(){return Object.entries(JSON.parse(fs.readFileSync(path.join(__dirname,'attack-audio-assets.json'),'utf8')).clips).map(([key,c])=>{const source=path.join(__dirname,'audio',c.file),b=fs.readFileSync(source);if(b.length!==c.bytes||hash(b)!==c.sha256)throw Error('Audio193 asset hash '+key);return{key,file:c.file,url:c.url,bytes:c.bytes,sha256:c.sha256,mime:'audio/wav',source};});}
module.exports={patchRuntime,assets,metadata,block};
