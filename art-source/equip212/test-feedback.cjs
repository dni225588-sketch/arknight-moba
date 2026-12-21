'use strict';

// Run against the assembled game, or test source layers against a frozen 2.0.11 copy in memory.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'../..'),game=path.resolve(process.argv[2]||path.join(root,'.local/equip212/game'));
const out=process.argv[3],base=require('../../docs/releases/2.0.11-source.json'),patch=require('./feedback-core.cjs');
const {browserCoreRange}=require('../../tools/add-theresis.cjs');
const read=(dir,file)=>fs.readFileSync(path.join(dir,file),'utf8');
const config=JSON.parse(read(game,'lan-config.json'));
const html=read(game,'moba_single.html'),bootstrap=html.match(/src="(assets\/[^"]*bootstrap[^"]+\.js)"/)[1];
const runtimeName=html.match(/data-runtime-05="assets\/([\w-]+\.js)"/)[1],runtime=read(game,'assets/'+runtimeName),br=browserCoreRange(runtime);
assert(read(game,bootstrap).includes('"runtime":"assets/'+runtimeName+'"'));
const digest=s=>crypto.createHash('sha256').update(s).digest('hex');
const embedded=runtime.slice(br.bodyStart,br.bodyEnd);
const report={runtime:runtimeName,runtimeSHA256:digest(runtime),sourceCoreSHA256:digest(read(game,'lan-core.cjs')),rules:{},sounds:{}};
const sourceAudio=JSON.parse(runtime.match(/const AUDIO37=(\{[^\r\n]+\});/)[1]);
const client=fs.readFileSync(path.join(__dirname,'feedback.js'),'utf8');
const clips=[...client.matchAll(/cue\('[a-z]+','#[a-f0-9]+','([^']+)'/g)].map(m=>m[1]);
for(const key of new Set(clips)){
  const file=sourceAudio[key];assert(file,key);const b=fs.readFileSync(path.join(game,file));assert.equal(b.toString('ascii',0,4),'RIFF',key);assert.equal(b.toString('ascii',8,12),'WAVE',key);
  let dataOffset=0,bytes=0,rate=0,channels=0,bits=0;
  for(let i=12;i+8<=b.length;){const tag=b.toString('ascii',i,i+4),sz=b.readUInt32LE(i+4);if(tag==='fmt '){assert.equal(b.readUInt16LE(i+8),1);channels=b.readUInt16LE(i+10);rate=b.readUInt32LE(i+12);bits=b.readUInt16LE(i+22);}if(tag==='data'){dataOffset=i+8;bytes=Math.min(sz,b.length-dataOffset);break;}i+=8+sz+(sz&1);}
  assert.equal(bits,16);assert(rate>0&&channels>0&&bytes>0);const samples=Math.min(bytes/2,Math.floor(rate*channels*.85));let sum=0,peak=0;
  for(let i=0;i<samples;i++){const v=b.readInt16LE(dataOffset+2*i)/32768;sum+=v*v;peak=Math.max(peak,Math.abs(v));}
  const rms=Math.sqrt(sum/samples);assert(rms>.002&&peak>.035,'Nearly silent playback: '+key);
  report.sounds[key]={file,sha256:digest(b),rate,channels,duration:bytes/(2*rate*channels),firstCueRms:rms,peak};
}
const bodies={server:read(game,'lan-core.cjs'),offline:embedded};
for(const [name,body] of Object.entries(bodies)){
  const candidate=body.includes('const recipient212='),code=candidate?body:patch.patch(body),loader=new Module(name);
  loader._compile(code,name+'.cjs');
  const {Match}=loader.exports;
  const testConfig={...config,openingFountain171:{enabled:false},solids:[],map:{...config.map,brushes:[],camps:[],crabs:[],towersE:[],towersA:[]}};
  function arena(){
    const seats=[['a','A','skadi'],['f','A','typhon'],['e','E','exusiai']].map(([id,team,hero])=>({id,name:id,hero,team}));
    const m=new Match(testConfig,seats,{fillAI:false});m.wave=99999;
    const [p,f,e]=m.players;for(const [i,u] of m.players.entries()){Object.assign(u,{x:i*4,z:0,cd:999,level:15});m.stats(u);u.hp=u.maxHp;}
    return{m,p,f,e};
  }
  const kinds=new Set(),anchors=[];
  for(const item of config.items.filter(v=>v.effects160?.active)){
    const {m,p,f,e}=arena(),kind=item.effects160.active,ground=['redemption','supportWard'].includes(kind);
    p.items=[item.id];m.stats(p);
    if(kind==='redemption')p.alive=false;
    const destination=ground?{x:30,z:2}:kind==='vow'||kind==='mikael'?f:e;
    const command={type:'item160',slot:0,p:{x:destination.x,z:destination.z},target:kind==='gunblade'?e.id:f.id};
    const initial=m.events.length;
    assert(m.intent(p.id,command),'Accepted '+name+' '+kind);
    const accepted=m.events.slice(initial).filter(x=>x.type==='equipment160'&&x.kind===kind&&x.equip212);assert.equal(accepted.length,1);
    const event=accepted[0];kinds.add(kind);
    const expected=kind==='gunblade'?e:kind==='mikael'||kind==='vow'?f:kind==='supportWard'?m.wards160.at(-1):kind==='redemption'?destination:p;
    assert.equal(event.x,expected.x,name+' '+kind);assert.equal(event.z,expected.z);
    assert.equal(event.to,kind==='gunblade'?e.id:['vow','mikael'].includes(kind)?f.id:undefined);
    const rejected=m.intent(p.id,command);assert(!rejected,'cooldown/consumed '+kind);assert.equal(m.events.filter(x=>x.type==='equipment160'&&x.kind===kind&&x.equip212).length,1);
    if(kind==='redemption'){
      const pending=m.pending13.find(x=>x.at===m.t+2.5);assert(pending);pending.run();
      const impact=m.events.find(x=>x.type==='equipment160'&&x.kind==='healArea');assert(impact?.equip212);assert.equal(impact.x,destination.x);
      assert(m.snapshot('A').events.some(x=>x.id===event.id),'dead owner cast should be visible to own team');
      const visible=m.visible;m.visible=function(team,u,sources){if(team==='E'&&u.x===destination.x&&u.z===destination.z)return false;return visible.call(this,team,u,sources);};
      assert(!m.snapshot('E').events.some(x=>x.id===event.id||x.id===impact.id),'enemy fog must hide both points');
      assert(m.snapshot().events.some(x=>x.id===impact.id),'full spectator');
    }
    anchors.push({kind,item:item.id,target:event.to??null,at:[event.x,event.z]});
  }
  report.rules[name]={candidate,bodySHA256:digest(code),allItems:anchors.length,kinds:[...kinds],anchors};
}
assert.deepEqual(report.rules.server.anchors,report.rules.offline.anchors);
report.passed=true;
if(out){fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n');}
console.log(JSON.stringify({passed:true,server:report.rules.server.allItems,offline:report.rules.offline.allItems,kinds:report.rules.server.kinds.length,uniqueSounds:Object.keys(report.sounds).length,candidate:report.rules.server.candidate,runtime:report.runtimeSHA256}));

