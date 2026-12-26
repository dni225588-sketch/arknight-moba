'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const hero=require('../art-source/duke234/hero.json');
const hooks=[
 ['this.skadiInit210();','this.skadiInit210();this.dukeInit234();'],
 ['const preHp11=u.hp;', 'if(this.dukeProtect234(u,dmg))return;const preHp11=u.hp;'],
 ['u.alive=false;u.anim=\'die\';if(u.noBounty149f)',"u.alive=false;u.anim='die';if(this.bloodCourt234)this.dukeDeath234(u,killer170);if(u.noBounty149f)"],
 ["magic=['eyja','logos','surtr','silence2'].includes(p.hero)","magic=['eyja','logos','surtr','silence2','duke234'].includes(p.hero)"],
 ["['wisdel','eyja','typhon','logos'].includes(p.hero)?Math.max(.15,dist(p,u)/65)","['wisdel','eyja','typhon','logos','duke234'].includes(p.hero)?Math.max(.15,dist(p,u)/65)"],
 ["else this.damage(p,u,n,magic);if(tr13", "else if(p.hero==='duke234'&&p.court234&&!p.court234.body)this.dukeBasic234(p,u,n);else this.damage(p,u,n,magic);if(tr13"],
 ["p.cd=cd;p.anim='attack';", "p.cd=cd/(1-(p.fogPenalty234||0));p.anim='attack';"],
 ["p.mp=Math.min(p.maxMp,p.mp+p.maxMp*.16*dt);", "if(!p.court234||p.court234.body)p.mp=Math.min(p.maxMp,p.mp+p.maxMp*.16*dt);"]
];
function patchCore(core,undo=false){
 const block='\n'+fs.readFileSync(require.resolve('../art-source/duke234/battle.js'),'utf8')+'\n';
 if(undo){assert(core.endsWith(block));core=core.slice(0,-block.length);}
 for(let [before,after] of hooks){
   if(undo)[before,after]=[after,before];
   assert.equal(core.split(before).length,2,'Ambiguous core anchor '+before);
   core=core.replace(before,()=>after);
 }
 return undo?core:core+block;
}
module.exports={patchCore,hero};
