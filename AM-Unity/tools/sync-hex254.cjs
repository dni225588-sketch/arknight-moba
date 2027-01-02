'use strict';
// node tools/sync-hex254.cjs <official repo> [--write]
// Read the frozen 2.5.4 client data as JSON. No runtime execution, no network.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const root=path.resolve(process.argv[2]), game=path.join(root,'.local/rel254/b3/game');
const out=path.join(__dirname,'../unity/Assets/Resources/Hex254'), write=process.argv.includes('--write');
const sha=data=>crypto.createHash('sha256').update(data).digest('hex');
const inv=fs.readFileSync(path.join(root,'docs/releases/2.5.4-files.json'));
assert.equal(sha(inv),JSON.parse(fs.readFileSync(path.join(root,'docs/releases/2.5.4-source.json'))).fileInventorySHA256);
const inventory=JSON.parse(inv).files;
function get(key){
 const bytes=fs.readFileSync(path.join(game,key));assert.equal(sha(bytes),inventory[key].sha256,key);
 return bytes;
}
const runtime='assets/release2540-f600154772715d40.js', js=get(runtime).toString();
const i=js.lastIndexOf('[{"id":"C01"'),j=js.indexOf(',"tiers":[',i);
assert(i>0&&j>i);
const cards=JSON.parse(js.slice(i,j)),tiers=JSON.parse(js.slice(j+9,js.indexOf(']',j)+1));
assert.equal(new Set(cards.map(c=>c.id)).size,63);assert.equal(tiers.length,6);
const core=get('lan-core.cjs').toString();
const hash=sha(get(runtime));
const names=new Map(),assets=[],pending=new Map();
if(write)fs.mkdirSync(out,{recursive:true});
function store(name,bytes){
 const f=path.join(out,name);if(write&&(!fs.existsSync(f)||sha(fs.readFileSync(f))!==sha(bytes)))fs.writeFileSync(f,bytes);
 assert.equal(sha(fs.readFileSync(f)),sha(bytes),name);
}
function asset(key,stem){
 if(!key)return '';
 if(names.has(key))return names.get(key);
 const b=get(key);assert.equal(b.subarray(1,4).toString(),'PNG');assert(!pending.has(stem));
 names.set(key,stem);pending.set(stem,b);store(stem+'.png',b);
 assets.push({stem,key,sha256:sha(b)});
 return stem;
}
// Normalize only the distance vocabulary of the frozen 2.5.4 card text.
// Keep the original coordinate values, independent of legacy yard equivalents.
function distanceText(text) {
 return text.replace(/世界单位(?:（\d+码）)?/g,'单位')
     .replace(/(半径|宽|距离上限)(\d+(?:\.\d+)?)(?![\d.]|单位)/g,'$1$2单位');
}
const list=cards.map(({id,name,category,rarity,description,rules,icon})=>{
 assert(core.includes('"id":"'+id+'","name":'+JSON.stringify(name)+',"category":"'+category+'","rarity":'+rarity),id);
 assert(description&&rules.length>0&&rarity>=1&&rarity<=6);
 return {id,name,category,rarity,description:distanceText(description),rules:rules.map(distanceText),icon:asset(icon,'art_'+id)};
});
const styles=tiers.map(({tier,roman,weight,frame,badge,tv})=>({tier,roman,weight,frame:asset(frame.path,'tier_'+tier),badge:asset(badge.path,'badge_'+tier),tv:asset(tv?.path,'tv')}));
store('catalog.json',Buffer.from(JSON.stringify({runtime,hash,cards:list,tiers:styles,assets},null,2)+'\n'));
console.log('HEX254_ASSETS_PASS',list.length,styles.length,assets.length,sha(fs.readFileSync(path.join(out,'catalog.json'))));