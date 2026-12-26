'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const clips={
 potion:'p_atk_heal_n',refill:'p_atk_heal_n',ironElixir:'b_char_defboost',artsElixir:'p_skill_firebuff',
 wrathElixir:'b_char_atkboost',actualize:'p_skill_mgcqilpnsd',rally:'p_atk_wrrsrd_n',ghostblade:'p_atk_wrrsrd_n',
 stasis:'b_char_defboost',ravenous:'p_imp_slice_n',tiamat:'p_imp_slice_n',profane:'p_imp_wrrsrd_h',stride:'p_imp_wrrsrd_n',
 titanic:'b_char_atkboost',randuin:'p_aoe_shieldatk_n',locket:'b_char_defboost',cleanse:'b_char_healboost',mikael:'b_char_healboost',
 gunblade:'p_imp_mechaxbow_h',rocket:'p_atk_smksndrt_n',vow:'p_atk_wtrbatnchr_n',redemption:'p_skill_mechaxbow_s_aimboost',
 healArea:'b_char_healboost',supportWard:'p_atk_mechaxbow_n'};
function wav(file,capture){
 const data=Buffer.from(capture.pcm,'base64'),head=Buffer.alloc(44);
 head.write('RIFF');head.writeUInt32LE(36+data.length,4);head.write('WAVEfmt ',8);head.writeUInt32LE(16,16);head.writeUInt16LE(1,20);
 head.writeUInt16LE(1,22);head.writeUInt32LE(capture.rate,24);head.writeUInt32LE(capture.rate*2,28);head.writeUInt16LE(2,32);head.writeUInt16LE(16,34);
 head.write('data',36);head.writeUInt32LE(data.length,40);fs.writeFileSync(file,Buffer.concat([head,data]));
}
module.exports=async function audit({page,fixture,dir,game,check,expected,report}){
 const cfg=JSON.parse(fs.readFileSync(path.join(game,'lan-config.json'),'utf8')),html=fs.readFileSync(path.join(game,'moba_single.html'),'utf8');
 const runtime=fs.readFileSync(path.join(game,html.match(/data-runtime-05="([^"]+)"/)[1]),'utf8');
 const registry=JSON.parse(runtime.match(/const AUDIO37=(\{[^\r\n]+\});/)[1]);
 const definitions=cfg.items.filter(i=>i.effects160?.active);
 assert.equal(definitions.length,32);assert.equal(new Set(definitions.map(i=>i.effects160.active)).size,23);
 // Unlock the same WebAudio context as a player using the first gear.
 const first=page.locator('#dockActiveEquipment194 [data-item="arena_3157"]');
 if(report.device==='pc')await first.click();else await first.tap();
 await page.waitForFunction(()=>window.__EQUIP_FEEDBACK212.status().recent.some(r=>r.kind==='stasis'&&r.phase==='audio'));
 await page.waitForTimeout(950);
 await page.evaluate(()=>window.installEquipmentRecorder212());
 const catalog=[...definitions.map(o=>({id:o.id,kind:o.effects160.active})),{id:'arena_3107',kind:'healArea'}];
 for(const spec of catalog){
  await page.evaluate(({id,origin})=>{
   const {p,m,ally,enemy,sync}=eqFixture;
   p.items=[id];p.level=18;p.alive=true;p.stun=0;p.shop160.cd={};p.shop160.stasis=0;p.shop160.refill=2;
   Object.assign(p,origin);Object.assign(ally,{x:p.x-4,z:p.z,hp:ally.maxHp/2,alive:true});Object.assign(enemy,{x:p.x+4,z:p.z,hp:enemy.maxHp,alive:true});
   m.stats(p);p.hp=p.maxHp*.6;m.pending13=[];m.t+=4;sync();
  },{id:spec.id,origin:fixture.origin});
  await page.waitForTimeout(220);
  if(spec.kind==='healArea'){
   await page.evaluate(()=>{const f=eqFixture;if(!f.m.intent(f.p.id,{type:'item160',slot:0,p:{x:f.ally.x,z:f.ally.z}}))throw Error('redemption precursor failed');f.sync();});
   await page.waitForTimeout(1050);
  }
  const event=await page.evaluate(kind=>{
   const {m,p,ally,enemy,sync}=eqFixture;const since=m.eventSeq;
   window.startEquipmentRecording212();
   if(kind==='healArea'){const task=m.pending13.find(x=>x.at===m.t+2.5);if(!task)throw Error('no delayed heal');m.t=task.at;task.run();}
   else {const target=['mikael','vow','redemption'].includes(kind)?ally:enemy;
    if(!m.intent(p.id,{type:'item160',slot:0,p:{x:target.x,z:target.z},target:target.id}))throw Error('item rejected '+kind);}
   sync();
   const e=m.events.find(e=>e.id>since&&e.kind===kind&&e.equip212);if(!e)throw Error('no accepted event '+kind);return e.id;
  },spec.kind);
  await page.waitForFunction(e=>window.__EQUIP_FEEDBACK212.status().recent.some(r=>r.id===e&&r.phase==='audio'),event,{timeout:5000});
  await page.waitForTimeout(930);
  const recorded=await page.evaluate(()=>window.endEquipmentRecording212());
  const file=spec.id+'-'+spec.kind+'.wav';assert(recorded.frames>0&&recorded.rms>.0001&&recorded.peak<1,file);
  wav(path.join(dir,file),recorded);const {pcm,...output}=recorded;
  const key=clips[spec.kind];assert(registry[key]);
  check(file,{...spec,event,clip:key,file,reference:registry[key],...output});
 }
 report.runtimeSHA256=expected;report.audioCount=catalog.length;
};
