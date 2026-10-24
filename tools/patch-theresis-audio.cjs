'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm'),crypto=require('crypto');
const ROOT=path.resolve(__dirname,'..'),BEGIN='/* THERESIS_AUDIO_20261024_BEGIN */',END='/* THERESIS_AUDIO_20261024_END */',ANCHOR='window.__EXPANSION.ready=true;';
function readAudioMeta(root=ROOT){return JSON.parse(fs.readFileSync(path.join(root,'heroes/theresis-audio-assets.json'),'utf8'));}
function buildRuntime(source,meta=readAudioMeta()){
 if(meta.hero!=='theresis'||!meta.clips)throw Error('Theresis original audio metadata required');
 const template=fs.readFileSync(path.join(ROOT,'heroes/theresis-audio-client.block.js'),'utf8').trim();
 if(template.split('__THERESIS_AUDIO_META__').length!==2)throw Error('Audio metadata placeholder must be unique');
 const block=template.replace('__THERESIS_AUDIO_META__',()=>JSON.stringify(meta));
 let out;const at=source.indexOf(BEGIN);
 if(at>=0){
  if(source.indexOf(BEGIN,at+BEGIN.length)>=0)throw Error('Duplicate Theresis audio block');
  const end=source.indexOf(END,at);if(end<0||source.indexOf(END,end+END.length)>=0)throw Error('Missing/duplicate Theresis audio end');
  out=source.slice(0,at)+block+source.slice(end+END.length);
 }else{
  const anchor=source.indexOf(ANCHOR);if(anchor<0||source.indexOf(ANCHOR,anchor+ANCHOR.length)>=0)throw Error('Audio ready anchor missing/duplicate');
  out=source.slice(0,anchor)+block+'\n'+source.slice(anchor);
 }
 new vm.Script(out,{filename:'theresis-audio-runtime.js'});return out;
}
function validateAssets(meta=readAudioMeta(),root=ROOT){
 return Object.entries(meta.clips).map(([key,clip])=>{
  const data=fs.readFileSync(path.join(root,'game/assets',clip.file)),sha256=crypto.createHash('sha256').update(data).digest('hex');
  if(data.length!==clip.bytes||sha256!==clip.sha256||clip.file!==sha256+'.wav')throw Error('Audio asset hash mismatch '+key);
  if(data.toString('ascii',0,4)!=='RIFF'||data.toString('ascii',8,12)!=='WAVE')throw Error('Not original decoded WAV '+key);
  if(typeof clip.native?.pathID!=='string'||!/^-?\d+$/.test(clip.native.pathID))throw Error('PathID must retain integer precision '+key);
  return{key,file:clip.file,bytes:data.length,sha256,duration:clip.duration,scheduled:clip.scheduled};
 });
}
function check(root=ROOT){
 const U=require('./jian186-patch-utils.cjs'),name=U.linkedRuntime(fs.readFileSync(path.join(root,'game/moba_single.html'),'utf8'));
 const source=fs.readFileSync(path.join(root,'game/assets',name),'utf8'),meta=readAudioMeta(root),out=buildRuntime(source,meta);
 if(buildRuntime(out,meta)!==out)throw Error('Audio patch not byte-idempotent');
 return{mode:'check-only; no game/runtime/html/manifest writes',runtime:name,bytes:Buffer.byteLength(out),sha256:crypto.createHash('sha256').update(out).digest('hex'),assets:validateAssets(meta,root)};
}
if(require.main===module)console.log(JSON.stringify(check(),null,2));
module.exports={buildRuntime,readAudioMeta,validateAssets,check,BEGIN,END,ANCHOR};
