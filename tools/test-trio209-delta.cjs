'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),S=require('./trio209-state.cjs');
const m=S.read(process.argv.includes('--dev')?'.local/trio209/dev-source.json':S.source),dir=path.join(S.root,m.game);
const read=p=>fs.readFileSync(path.join(dir,p),'utf8');
function extract(source,left,right){const a=source.indexOf(left),b=source.indexOf(right,a+left.length);assert(a>=0&&b>a);return source.slice(a,b);}
const send=new Function(extract(read('lan-server.cjs'),'const FIXED41=','function credential(')+';return buildDelta41')();
const receive=new Function('LAN',extract(read('assets/'+m.runtime),'function lanDiff41(','function lanSyncNet41(')+';return lanDiff41')({acc41:null});
function frame(pets,marks){return {units:[{id:'a',team:'A',hero:'lee',kind:'hero',x:0,z:0,alive:true,trio209:{ready:true},...(marks?{trioMarks209:marks}:{})}],roster:[],events:[],vision:[],trioSummons209:pets};}
const room={phase:'playing',tick41:1}, marks=[{owner:'b',stacks:1}],pet={id:'pet',x:1,z:2,owner:'a'};
function packet(f){return JSON.parse(JSON.stringify(send(room,'A',f)));}
let acc=receive(null,packet(frame([pet],marks)));
assert.deepEqual(acc.trioSummons209,[pet]);assert.deepEqual(acc.units[0].trioMarks209,marks);
room.tick41++;let delta=packet(frame([{...pet,x:3}],marks));assert.equal(delta.changed,true);assert.equal(delta.units.length,0);acc=receive(acc,delta);assert.equal(acc.trioSummons209[0].x,3);
room.tick41++;delta=packet(frame([],null));assert(delta.changed);acc=receive(acc,delta);assert.deepEqual(acc.units[0].trioMarks209,[]);assert.deepEqual(acc.trioSummons209,[]);
console.log('PASS first snapshot, summons-only delta, talisman detach and despawn.');
