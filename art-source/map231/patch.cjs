'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const code=['paving','court','reliquaries','scene'].map(n=>fs.readFileSync(path.join(__dirname,n+'.js'),'utf8')).join('\n');
const edits=[
  ['const profiles = isDuel ? Object.freeze({', "const profiles = isDuel ? Object.freeze({\n    sanguine231: Object.freeze({id:'sanguine231',label:'血魔大君 · 猩红长廊',description:'黑金宫墙、血棺与王庭纹章。保留原有单路兵线、基地、防御塔和草丛。'}),"],
  ["const active = override || savedAtBoot || (valid('laterano216')?'laterano216':'verdant184');","const active = override || savedAtBoot || (isDuel?'sanguine231':valid('laterano216')?'laterano216':'verdant184');"],
  ['function duelActive220(){',code+'\nfunction duelActive220(){\n  if(sanguineActive231())return true;'],
  ['function buildDuel149h(){','function buildDuel149h(){\n if(sanguineActive231())return buildSanguine231();'],
  ['function duelTitle220(m){return duelCard220(m)?',"function duelTitle220(m){return sanguineCard231(m)?'猩红长廊 · 1V1':duelCard220(m)?"],
  ['function mapMiniDuel149h(m){','function mapMiniDuel149h(m){\n if(sanguineCard231(m))return sanguineMini231(m);'],
  ['duelActive220()?duelFont220(team):','sanguineActive231()?courtFont231(team):duelActive220()?duelFont220(team):'],
  ["duelActive220()?'#bfbca7':","sanguineActive231()?'#484356':duelActive220()?'#bfbca7':"],
  ["duelActive220()?'#dbbb7c':","sanguineActive231()?'#ae865d':duelActive220()?'#dbbb7c':"]
];
function transform(text,reverse){
  for(const pair of reverse?edits.slice().reverse():edits){
    const [from,to]=reverse?[pair[1],pair[0]]:pair;
    assert.equal(text.split(from).length,2,'MAP-231 anchor: '+from.slice(0,80));
    text=text.replace(from,()=>to);
  }
  return text;
}
module.exports={apply:s=>transform(s,false),strip:s=>transform(s,true)};
