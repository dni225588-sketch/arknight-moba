'use strict';
// Stage-only patch. Keep the original native effects/animations and visibility rules.
const assert=require('node:assert/strict'),vm=require('node:vm');
const START='function gladiiaSyncLoops171(snap){',END='function gladiiaStopRGroups171(id)';
const REPLACEMENT=`function gladiiaSyncLoops171(snap){
 const wanted=new Set(),zones=snap.gladiiaZones171||(snap.units||[]).filter(p=>p.hero==='gladiia'&&p.alive&&p.gladiia171?.r).map(p=>({owner:p.id,team:p.team,...p.gladiia171.r}));
 const ready=key=>(GLADIIA_FX171.extra[key]||[]).every(r=>!r.nativeGladiiaSkin171||Object.values(r.texenv||{}).every(k=>textures32.get(k)?.image?.width));
 const tryFx=(row,prop,key,p,center,scale,floor)=>{
  if(row[prop]||!ready(key)||NATIVE10.clock<(row[prop+'Retry171']||0))return;
  row[prop+'Retry171']=NATIVE10.clock+.25;
  const g=gladiiaFx171(p,key,floor?center:gladiiaPoint171(p),floor?()=>center:()=>gladiiaPoint171(LAN.snapshot?.units.find(u=>u.id===p.id)||p),scale,floor);
  // Native group creation may succeed with no systems when assets or budget are unavailable.
  if(g&&(g.systems?.length||g.nativeOrdinaryHolders194?.size))row[prop]=g;else if(g)nStop10(g);
 };
 for(const r of zones){if(r.phase!=='channel')continue;const p=snap.units.find(u=>u.id===r.owner)||{id:r.owner,team:r.team,hero:'gladiia',x:r.x,z:r.z,alive:false};
  const center={x:r.x,z:r.z};if(!gladiiaVisible171(p,center,true))continue;wanted.add(p.id);
  let row=GLADIIA171.loops.get(p.id);if(!row){row={g:null,mesh:null,caster:null,center};GLADIIA171.loops.set(p.id,row);if(!GLADIIA171.loopAudio.has(p.id))gladiiaLoopAudio171(p,center);}
  tryFx(row,'g','rLoop',p,row.center,1.15,true);tryFx(row,'mesh','rMesh',p,row.center,GLADIIA_R_MESH_SCALE171,true);
  if(!gladiiaVisible171(p,p)){nStop10(row.caster);row.caster=null;}else tryFx(row,'caster','rCaster',p,row.center,.55,false);
  if(!row.chant171&&p.alive&&gladiiaVisible171(p,p)){const v=p.id===LAN.id?battle:LAN.views.get(p.id);if(v?.data?.findAnimation('Skill_3_Chant')){gladiiaPose171(p,'Skill_3_Chant',Math.max(.1,r.end-snap.time),true);row.chant171=true;}}
 }
 for(const [id,row]of GLADIIA171.loops)if(!wanted.has(id)){gladiiaStopRGroups171(id);gladiiaStopLoopAudio171(id);GLADIIA171.loops.delete(id);}
}
`;
function patchRuntime(s){const a=s.indexOf(START),b=s.indexOf(END,a);assert(a>=0&&b>a&&s.indexOf(START,a+1)<0&&s.indexOf(END,b+1)<0,'Unique Gladiia channel block required');if(s.slice(a,b)===REPLACEMENT)return s;const original=s.slice(a,b);assert(original.includes("gladiiaPose171(p,'Skill_3_Chant'")&&original.includes('GLADIIA171.loops.set(p.id,{g,mesh,caster,center})'),'Unexpected original channel implementation');const out=s.slice(0,a)+REPLACEMENT+s.slice(b);new vm.Script(out);return out;}
module.exports={START,END,REPLACEMENT,patchRuntime};
