'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {sha256,uniqueIndex,linkedRuntime,commitFiles}=require('./jian186-patch-utils.cjs');
const ROOT=path.resolve(__dirname,'..'),SOURCE=path.join(ROOT,'art-source/mobile188');
function block(source,start,end,replacement,label){
 const a=uniqueIndex(source,start,label+' start'),b=uniqueIndex(source,end,label+' end');
 if(b<a)throw Error(label+': reversed boundaries');
 return source.slice(0,a)+replacement+source.slice(b+end.length);
}
function applyRuntime(source){
 const nl=source.includes('\r\n')?'\r\n':'\n';
 const capture=fs.readFileSync(path.join(SOURCE,'capture.js'),'utf8').trim().replace(/\r?\n/g,nl);
 const runtime=fs.readFileSync(path.join(SOURCE,'runtime.js'),'utf8').trim().replace(/\r?\n/g,nl);
 if(!source.includes('/* TARGETING181_END */'))throw Error('Apply the reviewed PR #1 TARGETING181 import before mobile188');
 if(source.includes('/* MOBILE_CAPTURE188_BEGIN */'))source=block(source,'/* MOBILE_CAPTURE188_BEGIN */','/* MOBILE_CAPTURE188_END */',capture,'capture188');
 else{
  const a=uniqueIndex(source,'function mobileCapture149o(', 'original capture'),b=uniqueIndex(source,'function mobileButton149o(', 'button boundary');
  if(b<a)throw Error('Unexpected mobile capture boundary');
  source=source.slice(0,a)+capture+nl+source.slice(b);
 }
 const before="window.addEventListener('resize',()=>{mobileReset149o();mobileLayout149o()});";
 const old188="window.addEventListener('resize',()=>{mobileResize188();mobileLayout149o()});";
 const after="window.addEventListener('resize',()=>{window.__mobileResize188?.();mobileLayout149o()});";
 if(source.includes(before))source=source.slice(0,uniqueIndex(source,before))+source.slice(uniqueIndex(source,before)).replace(before,after);
 else if(source.includes(old188))source=source.replace(old188,after);
 else uniqueIndex(source,after,'resize188');
 if(source.includes('/* MOBILE_CONTROLS188_BEGIN */'))source=block(source,'/* MOBILE_CONTROLS188_BEGIN */','/* MOBILE_CONTROLS188_END */',runtime,'runtime188');
 else{
  const at=uniqueIndex(source,'window.__EXPANSION.ready=true;scoreInit();','bootstrap boundary');
  source=source.slice(0,at)+runtime+nl+nl+source.slice(at);
 }
 new vm.Script(source,{filename:'mobile-controls188-runtime.js'});return source;
}
function applyHtml(html){
 const css=fs.readFileSync(path.join(SOURCE,'mobile.css'),'utf8').trim();
 const style='<style id="mobileControls188">\n'+css+'\n</style>';
 if(html.includes('<style id="mobileControls188">'))return block(html,'<style id="mobileControls188">','/* MOBILE_LAYOUT188_END */\n</style>',style,'mobile CSS');
 const at=uniqueIndex(html,'</head>','head boundary');return html.slice(0,at)+style+'\n'+html.slice(at);
}
function prepare(root=ROOT){
 const htmlPath=path.join(root,'game/moba_single.html'),manifestPath=path.join(root,'game/assets-manifest.json');
 let html=fs.readFileSync(htmlPath,'utf8');const oldName=linkedRuntime(html),oldPath=path.join(root,'game/assets',oldName);
 const old=fs.readFileSync(oldPath,'utf8'),next=applyRuntime(old),name='runtime-05-'+sha256(next).slice(0,20)+'.js';
 html=applyHtml(html).replaceAll(oldName,name);
 const manifest=JSON.parse(fs.readFileSync(manifestPath,'utf8'));delete manifest[oldName];
 manifest[name]={mime:'text/javascript',bytes:Buffer.byteLength(next,'utf8')};
 return {oldName,name,source:next,html,changes:[[path.join(root,'game/assets',name),next],[htmlPath,html],[manifestPath,JSON.stringify(manifest)]],removals:name===oldName?[]:[oldPath]};
}
if(require.main===module){
 const result=prepare();
 if(process.argv.includes('--apply')){
  const count=commitFiles(result.changes,result.removals);
  console.log(JSON.stringify({applied:true,files:count,oldRuntime:result.oldName,runtime:result.name,bytes:Buffer.byteLength(result.source),scope:'client mobile pointer lifecycle, responsive panels, authoritative attack animation only'}));
 }else console.log(JSON.stringify({dryRun:true,oldRuntime:result.oldName,runtime:result.name,bytes:Buffer.byteLength(result.source),apply:'node tools/patch-mobile-controls188.cjs --apply'}));
}
module.exports={applyRuntime,applyHtml,prepare};
