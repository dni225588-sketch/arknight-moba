'use strict';
const fs=require('fs'),assert=require('assert/strict');
function swap(s,a,b){
 assert.equal(s.split(a).length,2,a);return s.replace(a,()=>b);
}
// Audio metadata only. Keep the hit event type, position, target and all damage logic.
exports.core=function(s){
 s=swap(s,'function effect(m,p,action,to=p,duration=.45,radius=0,origin=p){','function effect(m,p,action,to=p,duration=.45,radius=0,origin=p,audio250=null){');
 s=swap(s,"m.emit({type:'duke234',action,team:p.team,","m.emit({type:'duke234',action,...(audio250?{audio250}:{}),team:p.team,");
 s=swap(s,"effect(m,u,'hit',target,.25);","effect(m,u,'hit',target,.25,0,u,u.fromColumn235?'columnPet250':null);");
 return swap(s,"else effect(m,p,'hit',u);","else effect(m,p,'hit',u,.45,0,p,'column250');");
};
exports.patch=function(s){
 // A lethal column also triggers the generic defeat chime. Duck it on that
 // exact target and frame only. All other kills keep their configured volume.
 s=swap(s,"request({...unit,...visible,id,hero:unit.hero},{key:S.epoch+","request({...unit,...visible,id,hero:unit.hero,softCourt250:(snap.events||[]).some(fx=>fx.type==='duke234'&&fx.action==='rHit'&&fx.to===id&&fx.time>S.time-.001)},{key:S.epoch+");
 s=swap(s,'Number.isFinite(configured)?configured:.55))*location.volumeScale;', 'Number.isFinite(configured)?configured:.55))*location.volumeScale*(unit.softCourt250?.29:1);');
 const start='function playCourtSound234(action,e){';
 s=swap(s,start,fs.readFileSync(__dirname+'/court-mix.js','utf8')+'\n '+start);
 s=swap(s,"q:[['e_atk_bldmnrchmgc',.115,0],['e_atk_bldmnrchfgrls',.115,.24]]","q:[['e_atk_bldmnrchmgc',.082,0],['e_atk_bldmnrchfgrls',.074,.26]]");
 s=swap(s,'src.buffer=courtBank234.get(clip);node.gain.value=gain;', "src.buffer=action==='q'?veil250(courtBank234.get(clip)):courtBank234.get(clip);node.gain.value=gain;");
 s=swap(s,'if(playCourtSound234(action,e))return;', 'if(playCourtSound234(action,e)||playWash250(action,e))return;');
 s=swap(s,"if(key==='rHit')return;","if(key==='rHit'){sound('column250',e);return;}");
 s=swap(s,'sound(key,e);\n  const pose=poses[key];',"sound(e.audio250||key,e);\n  const pose=poses[key];");
 s=swap(s,'for(const key of Object.keys(audioAt))delete audioAt[key];','for(const key of Object.keys(audioAt))delete audioAt[key];for(const key of Object.keys(courtPlayed250))delete courtPlayed250[key];');
 return swap(s,'nativeAudio:courtSoundStatus234(),motion:', 'nativeAudio:courtSoundStatus234(),soft250:{...courtPlayed250},motion:');
};
