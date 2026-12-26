'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const BEGIN='/* CLOUD_LOBBY199_BEGIN */',END='/* CLOUD_LOBBY199_END */';
const edits=[
 ['const response=await fetch("/api/"+action,{method:"POST",','const response=await (window.__LOBBY_FETCH199||fetch)((window.__LOBBY_ENDPOINT199?.()||"")+"/api/"+action,{method:"POST",'],
 ['new EventSource("/api/events?token="+encodeURIComponent(LAN.token))','new EventSource((window.__LOBBY_ENDPOINT199?.()||"")+"/api/events?token="+encodeURIComponent(LAN.token))'],
 ['fetch("/api/status",{cache:"no-store"})','fetch((window.__LOBBY_ENDPOINT199?.()||"")+"/api/status",{cache:"no-store"})'],
 ["fetch('/api/status',{cache:'no-store'})","fetch((window.__LOBBY_ENDPOINT199?.()||'')+'/api/status',{cache:'no-store'})"]
];
function replaceAllBounded(s,a,b){const count=s.split(a).length-1;assert(count>0&&count<=3,'Known lobby anchor: '+a+' count '+count);return s.split(a).join(b);}
function block(){const css=fs.readFileSync(path.join(__dirname,'lobby-client.css'),'utf8');const js=fs.readFileSync(path.join(__dirname,'lobby-client.js'),'utf8');return '\n'+BEGIN+'\n'+js.replace('/* LOBBY199_STYLE */',JSON.stringify(css))+'\n'+END+'\n';}
function stripRuntime(s){if(!s.includes(BEGIN))return s;const a=s.indexOf('\n'+BEGIN+'\n'),b=s.indexOf('\n'+END+'\n',a);assert(a>=0&&b>a&&s.indexOf(BEGIN,a+BEGIN.length+2)<0);s=s.slice(0,a)+s.slice(b+('\n'+END+'\n').length);for(const[a,b]of [...edits].reverse())s=replaceAllBounded(s,b,a);return s;}
function patchRuntime(s){if(s.includes(BEGIN)){assert.equal(patchRuntime(stripRuntime(s)),s);return s;}for(const[a,b]of edits)s=replaceAllBounded(s,a,b);const anchor='window.__EXPANSION.ready=true;';assert.equal(s.split(anchor).length,2,'Unique lobby installation point');s=s.replace(anchor,block()+anchor);new vm.Script(s);return s;}
module.exports={BEGIN,END,patchRuntime,stripRuntime,patchCore:s=>s,stripCore:s=>s};
