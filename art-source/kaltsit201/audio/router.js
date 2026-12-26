function createKaltsitAudio201(clips,visual){
 const seen=new Set(),visiblePets=new Map();
 function observe(snapshot,fresh,a){
  const units=new Map((snapshot.units||[]).map(u=>[u.id,u]));
  for(const u of units.values())if(u.kaltsitPet201&&u.visible!==false){visiblePets.set(u.id,{id:u.id,time:snapshot.time,life:u.ownerLife201,generation:u.petGeneration201});while(visiblePets.size>32)visiblePets.delete(visiblePets.keys().next().value)}
  for(const e of fresh||[]){
   if(e.type!=='kaltsit201'||e.id==null||seen.has(e.id)||!Number.isFinite(e.time)||snapshot.time-e.time>.7||e.time-snapshot.time>.1)continue;
   const authorityDeath=e.action==='petDeath'&&e.visiblePetDeath201===true&&e.owner==null&&e.actor===e.from&&/^kaltsit201-pet-\d+$/.test(e.actor)&&Number.isInteger(e.life)&&e.life>0&&Number.isInteger(e.generation)&&e.generation>0&&Number.isFinite(e.x)&&Number.isFinite(e.z);
   const owner=units.get(e.owner),doctor=owner?.hero==='kaltsit'&&owner.visible!==false?owner:null,actor=units.get(e.actor),pet=actor?.kaltsitPet201&&actor.visible!==false?actor:null,cached=visiblePets.get(e.actor),recentMissing=!actor&&['petDeath','petEnd'].includes(e.action)&&cached&&snapshot.time-cached.time>=0&&snapshot.time-cached.time<=.7&&cached.life===e.life&&cached.generation===e.generation;
   if(!doctor&&!pet&&!recentMissing&&!authorityDeath||actor?.visible===false&&!authorityDeath)continue;
   const life=doctor?.kaltsit201?.life??pet?.ownerLife201??(recentMissing?cached.life:null),generation=pet?.petGeneration201??(recentMissing?cached.generation:null);
   if(life!=null&&e.life!==life||generation!=null&&e.generation!==generation)continue;
   const source=doctor?.id||pet?.id||e.actor,visibleEvent={...e,owner:doctor?e.owner:null,visiblePet201:!!pet||!!recentMissing||authorityDeath,presentationSource201:source};
   seen.add(e.id);while(seen.size>768)seen.delete(seen.values().next().value);visual?.(visibleEvent,snapshot);
   const normalized={...visibleEvent,from:source,kaltsitPetDeathVisible201:!doctor&&(!!recentMissing||authorityDeath)&&e.action==='petDeath'},at=Number.isFinite(e.impactX)&&Number.isFinite(e.impactZ)?{x:e.impactX,z:e.impactZ}:{x:e.x,z:e.z},tag='kaltsit201:'+source+':'+e.life+':'+e.generation+':'+(e.attackId??e.castId??e.id)+':'+e.action;
   const request=(key,volume=.28,suffix='')=>{if(clips[key])a.request(key,normalized,{at,volume,tag:tag+suffix,gap:.08,cancelTag:'kaltsit201:'+source+':'+e.life+':'+e.generation})};
   if(e.action==='healHit')request('p_atk_healpistol_n',.29);
   else if(e.action==='petHit'){if(e.trueDamage){request('p_atk_Mon3tr_n',.29,':claw');request('p_aoe_Mon3tr2_n',.25,':impact')}else{request('p_aoe_Mon3tr_n',.27,':claw');request('p_imp_prick_n',.20,':impact')}}
   else if(e.action==='petSpawn')request('b_char_Mon3tr',.31);
   else if(e.action==='petDeath'){request('b_char_mon3terdieroar_phase0',.26,':roar');request('b_char_mon3terdieexplo_phase2',.30,':explosion')}
   else if(e.action==='qStart')request('b_char_defboost',.29);
   else if(e.action==='eCast')request('b_char_atkboost',.27);
   else if(e.action==='rStart')request('p_skill_Mon3trburst',.31);
   else if(e.action==='petEnd')a.cancel('kaltsit201:'+source+':'+e.life+':'+e.generation);
  }
 }
 return{hero:'kaltsit',clips,observe,reset(){seen.clear();visiblePets.clear()}};
}
