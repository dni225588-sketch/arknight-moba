'use strict';
// Local, unmodified release server. Sandbox only grants caster levels and freezes lane spawns.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),W=require('./workflow.cjs');
const tag=process.argv[2];assert(/^b[1-9]\d*$/.test(tag));
const netFile=path.resolve(__dirname,'../reports/duke234/network-'+tag+'.json'),n=require(netFile);
const fixture=path.join(__dirname,'test-duke234-network.cjs'),s=fs.readFileSync(fixture,'utf8');
assert(n.passed);assert.equal(W.fileHash(fixture),n.testSHA256);
const report={task:'BOSS-234-27',passed:false,tag,networkSHA256:W.fileHash(netFile),testSHA256:W.fileHash(__filename),fixtureSHA256:n.testSHA256,
 method:'Localhost HTTP/SSE. Only caster level and minion freeze use the local sandbox. Real movement from fountains, normal attacks, R, body expiry, delta merge, movement sequence and TTL.',
 assertions:[]};
function test(label,ok){assert(ok,label);report.assertions.push(label);}
const pos=u=>({x:u.x,z:u.z}),d=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const samples=new Map();
function observe(c,v){
 const a=samples.get(c)||[];samples.set(c,a);
 const u=c.snap.units.find(x=>x.duke234&&x.team==='A');if(!u)return;
 const {time}=c.snap, {id,hero,team,hp,skillCd}=u, {bodyId,possessed,remaining}=u.duke234;
 const changes=Object.hasOwn(v.snapshot.units?.find(q=>q.id===id)?.duke234||{},'possessed');
 a.push({time,id,hero,team,hp,...pos(u),bodyId,possessed,remaining,cd:skillCd?.[2],delta:!!v.delta,changes:!!changes});
}
async function exercise({owner,opponent,ally,cmd,row,api,until,files}){
 for(const [key,value] of Object.entries(files)){assert.equal(n[key],value);report[key]=value;}
 const me=()=>row(owner,owner.id),foe=()=>row(opponent,opponent.id),wait=(t)=>until(()=>owner.snap.time>=t,'t='+t);
 const order=(c,q)=>cmd(c,q).then(r=>{assert(r.accepted,JSON.stringify({q,r}));return r;});
 await order(owner,{type:'dev',level:18,clearMinions:true,freezeWave:true});
 for(let i=0;i<3;i++)await order(owner,{type:'learn',i:2});
 await wait(5.15);
 const go=(seat,t)=>order(seat,{type:'moveTo',x:t,z:t});
 await Promise.all([go(owner,-1.8),go(opponent,1.8)]);
 await until(()=>d(me(),{x:-1.8,z:-1.8})<1.45&&d(foe(),{x:1.8,z:1.8})<1.45,'meet in center',30000);
 await wait(owner.snap.time+.3);
 console.log('center',owner.snap.time,pos(me()),pos(foe()));
 await order(owner,{type:'attack',p:pos(foe()),target:opponent.id});
 await until(()=>me().duke234.unlocked&&foe().hp<foe().maxHp*.4,'R available',7500);
 report.before={time:owner.snap.time,hero:me().hero,team:me().team,hp:me().hp,preyHp:foe().hp,preyMax:foe().maxHp};
 console.log('prey',report.before);
 await order(owner,{type:'skill',i:2,p:pos(foe())});
 await until(()=>me().duke234.bodyId===opponent.id&&foe().alive===false,'taken',2500);
 test('Body belongs to caster seat and original team',me().team==='A'&&me().duke234.possessed==='typhon'&&foe().team==='E');
 test('R and recall rejected while possessing',!(await cmd(owner,{type:'skill',i:2,p:pos(me())})).accepted&&!(await cmd(owner,{type:'recall'})).accepted);
 test('Victim cannot order another movement destination while dead',!(await cmd(opponent,{type:'moveTo',x:7,z:7})).accepted);
 const {epoch}=await api('move-session',{},owner);
 const move=(seq,x=1,token=epoch)=>cmd(owner,{type:'move',x,z:0,moveOrder199:{epoch:token,seq}});
 const start=pos(me()),t=owner.snap.time;
 test('Borrowed body accepts movement',(await move(2)).accepted);
 const stale=await move(1,-1);
 test('Older movement rejected',!stale.accepted&&!!stale.reason);
 await wait(t+1);const idle=pos(me());await wait(t+1.5);
 report.ttl={start,idle,later:pos(me()),stale:stale.reason};
 test('Unrefreshed direction expires automatically',idle.x>start.x+1&&d(me(),idle)<.1);
 await until(()=>me().duke234.remaining<.35&&me().duke234.remaining>0,'about to return',5000);
 test('Last body movement accepted',(await move(3,-1)).accepted);
 await until(()=>me().hero==='duke234'&&me().duke234.bodyId===null&&owner.actions.has('return'),'return',2000);
 const now=owner.snap.time,returned=pos(me());
 test('Restored caster and cooldown after return',me().team==='A'&&me().duke234.remaining===0&&me().duke234.possessed===null&&me().skillCd[2]>0&&me().hp>=report.before.hp-1);
 const replay=await move(3,-1);
 const next=await api('move-session',{},owner);
 const obsolete=await move(4,-1);
 test('Previous sequence and superseded session refused',!replay.accepted&&!obsolete.accepted&&!!obsolete.reason);
 await wait(now+.45);
 test('Expired body movement does not carry over',d(me(),returned)<.1);
 test('Restored caster cannot immediately recast R',!(await cmd(owner,{type:'skill',i:2,p:returned})).accepted);
 test('Fresh caster movement accepted',(await move(1,-1,next.epoch)).accepted);
 const movedAt=owner.snap.time;
 for(let seq=2;seq<8&&me().x>=returned.x-.5;seq++){
   await wait(movedAt+(seq-1)*.1);assert((await move(seq,-1,next.epoch)).accepted);
 }
 await wait(movedAt+.8);

 const freshMoved=me().x<returned.x-.5;
 report.after={time:owner.snap.time,team:me().team,hp:me().hp,hero:me().hero,cd:me().skillCd[2],returned,after:pos(me()),stale:replay.reason,obsolete:obsolete.reason};
 report.streams={};
 for(const [name,c] of Object.entries({owner,ally})){
   const a=samples.get(c),take=a.find(q=>q.bodyId===opponent.id),end=a.find(q=>q.time>take.time&&q.bodyId===null),last=a.filter(q=>q.bodyId===opponent.id).at(-1);
   const duration=end.time-take.time;
   report.streams[name]={take,last,end,duration,full:c.full,delta:c.delta};
   test(name+' take/return events and ~5s possession',c.actions.has('take')&&c.actions.has('return')&&Math.abs(duration-5)<.21&&take.id===owner.id&&end.id===owner.id);
   test(name+' same team, possessed and cleared body synchronized',take.team==='A'&&end.team==='A'&&end.bodyId===null&&end.possessed===null&&take.changes&&end.changes);
   test(name+' transition keyframes and normal delta updates',!take.delta&&!end.delta&&a.some(q=>q.time>take.time&&q.time<end.time&&q.delta&&q.changes)&&a.some(q=>q.time>end.time&&q.delta));
   test(name+' returned at borrowed position',d(last,end)<2.5);
 }
 report.failures=[];
 if(!freshMoved)report.failures.push('Fresh caster did not move');else test('Fresh caster position follows new movement',true);
 for(const [name,{take,last,end}] of Object.entries(report.streams)){
   if(take.hero!=='typhon'||last.hero!=='typhon'||end.hero!=='duke234')report.failures.push({name,expected:'typhon -> duke234',received:[take.hero,last.hero,end.hero]});
   else test(name+' hero identity changes with possession and returns',true);
 }
 report.passed=report.failures.length===0;
 const out=path.resolve(__dirname,'../reports/duke234/control-expiry-'+tag+'.json');
 fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 console.log(out,W.fileHash(out),report.assertions.length,report.streams.owner);assert(report.passed,JSON.stringify(report.failures));
}
// Same SHA-checked test fixture and real runtime lanDiff41 merge used by the network acceptance test.
const begin=s.indexOf('    const start=row(owner,owner.id);'),end=s.indexOf('  }finally{clearInterval(heartbeat);');
assert(begin>0&&end>begin);
const setup=s.slice(0,begin).replace('const operator=c.snap.units.find','observe(c,v);const operator=c.snap.units.find');
const cleanup=s.slice(end,s.indexOf('run().catch(',end));
assert(cleanup.includes('host.kill()'));
new Function('require','__dirname','__filename','observe','exercise',setup+'await exercise({owner,opponent,ally,cmd,row,api,until,files});\n'+cleanup+'\nreturn run()')(require,__dirname,fixture,observe,exercise).catch(e=>{console.error(e,report,samples.values().next().value?.slice(-2));process.exitCode=1;});

