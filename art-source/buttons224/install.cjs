'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const files=['voices.js','buttons.js','settings.css'];
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8');
function once(text,needle,replacement){
  assert.equal(text.split(needle).length,2,'UI-224 anchor changed: '+needle);
  return text.replace(needle,()=>replacement);
}
const tag='<script id="terminalButtons224">window.__BUTTONS224=(()=>{\n'+read('voices.js')+'\n'+read('buttons.js')+'\nreturn installButtons224();})();</script>';
const row='<div id="buttonRow224" class="st21row"><span><label for="buttonSound224">按钮音效</label></span>'+
  '<span id="buttonControl224"><input id="buttonSound224" type="checkbox" aria-label="按钮音效">'+
  '<input type="range" min="0" max="100" step="1" id="buttonLevel224" aria-label="按钮音效音量">'+
  '<output for="buttonLevel224" id="buttonValue224"></output></span></div>';
function runtime(source){
  let t=once(source,'let audioCtx=null;const sfxBuf={};','let audioCtx=window.__BUTTONS224.use(ensureAudio);const sfxBuf={};');
  const anchor='<div class="st21row"><span>默认战斗速度</span>';
  t=once(t,anchor,row+anchor);
  const end='const nb=g.querySelector("[id=\'notice21RowBtn\']");';
  return once(t,end,'window.__BUTTONS224.sync();'+end);
}
function html(source){
  const head='<meta charset="utf-8" />';
  return once(source,head,head+tag+'<style id="buttonStyles224">'+read('settings.css')+'</style>');
}
function editor(source){
  const head='<head><meta charset="utf-8">';
  return once(source,head,head+tag);
}
module.exports={files,runtime,html,editor};

