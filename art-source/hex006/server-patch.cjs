'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm');
const tag='/* HEX206_SERVER */';
const pairs=[
 ["const roomConfig149h=(r,mapId=r.mapId)=>({...config,...config.maps17[mapId],balance149k:r.balance149k||config.balance149k});","const roomConfig149h=(r,mapId=r.mapId)=>({...config,...config.maps17[mapId],balance149k:r.balance149k||config.balance149k,hex206:{enabled:r.hexMode206===true}});"+tag],
 ['mapId:r.mapId,mapName:config.maps17[r.mapId].map.name','hexMode206:r.hexMode206===true,mapId:r.mapId,mapName:config.maps17[r.mapId].map.name'+tag],
 ["'emote001'/* EMOTE001_PUBLIC_COMMAND */].includes(b.type)","'emote001'/* EMOTE001_PUBLIC_COMMAND */,'hexSelect206','hexActive206'/* HEX206_PUBLIC_COMMAND */].includes(b.type)"],
 ["r={code,mapId:b.mapId||config.map.id,players:[],host:null,match:null,fillAI:b.fillAI!==false", "r={code,mapId:b.mapId||config.map.id,players:[],host:null,match:null,hexMode206:b.hexMode206===true,fillAI:b.fillAI!==false"+tag],
 ["if(action==='create'){if(b.mapId!==undefined&&!Object.hasOwn(config.maps17,b.mapId))", "if(action==='create'){if(b.hexMode206!==undefined&&typeof b.hexMode206!=='boolean')throw Error('无效的海克斯模式设置');"+tag+"if(b.mapId!==undefined&&!Object.hasOwn(config.maps17,b.mapId))"],
 ["if(r.match&&(b.mapId!==undefined||b.fillAI!==undefined||b.bpEnabled!==undefined))", "if(r.match&&(b.mapId!==undefined||b.fillAI!==undefined||b.bpEnabled!==undefined||b.hexMode206!==undefined))"+tag],
 ["if(b.mapId===undefined&&b.fillAI===undefined&&b.dev===undefined&&b.bpEnabled===undefined)", "if(b.mapId===undefined&&b.fillAI===undefined&&b.dev===undefined&&b.bpEnabled===undefined&&b.hexMode206===undefined)"+tag],
 ["for(const key of ['fillAI','dev','bpEnabled'])", "for(const key of ['fillAI','dev','bpEnabled','hexMode206'])"+tag],
 ["||(b.bpEnabled!==undefined&&b.bpEnabled!==(r.bpEnabled!==false));if(b.mapId!==undefined)", "||(b.bpEnabled!==undefined&&b.bpEnabled!==(r.bpEnabled!==false))||(b.hexMode206!==undefined&&b.hexMode206!==r.hexMode206);if(b.hexMode206!==undefined)r.hexMode206=b.hexMode206;"+tag+"if(b.mapId!==undefined)"],
 ["return{balance149k:c.balance149k,balance:c.balance,heroes:c.heroes,items:c.items,shop160:c.shop160,map:c.map,solids:c.solids};", "return{hex206:{enabled:r.hexMode206===true},balance149k:c.balance149k,balance:c.balance,heroes:c.heroes,items:c.items,shop160:c.shop160,map:c.map,solids:c.solids};"+tag]
];
function replace(s,a,b,label){assert.equal(s.split(a).length,2,label);return s.replace(a,b);}
function patchServer(source){assert(!source.includes(tag),'Hex server already installed');let s=source;for(const[a,b]of pairs)s=replace(s,a,b,'HEX206 server anchor');new vm.Script(s);assert.equal(stripServer(s),source);return s;}
function stripServer(source){if(!source.includes(tag))return source;let s=source;for(const[a,b]of pairs.slice().reverse())s=replace(s,b,a,'HEX206 inverse');return s;}
module.exports={patchServer,stripServer};
