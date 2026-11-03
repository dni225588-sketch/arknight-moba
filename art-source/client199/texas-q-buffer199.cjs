'use strict';
// One authoritative exception only. No protocol, metadata, client transport,
// targeting validation, ordinary attacks or timing profiles are changed.
const assert=require('node:assert/strict'),vm=require('node:vm');
const A={browserCoreRange(s){const head='const CORE23=(()=>{const module={exports:{}};',tail='return module.exports;})();',start=s.indexOf(head),bodyEnd=s.indexOf(tail);assert(start>=0&&s.indexOf(head,start+head.length)<0,'Unique CORE23 head');assert(bodyEnd>start+head.length&&s.indexOf(tail,bodyEnd+tail.length)<0,'Unique CORE23 return');return{bodyStart:start+head.length,bodyEnd};}};
const BEGIN='/* FEEDBACK_TARGETING199_CORE_BEGIN */',END='/* FEEDBACK_TARGETING199_CORE_END */';
const MARKER='TEXAS_Q_BUFFER199_NATIVE';
const OLD="    const id=c.target199??c.target,u=this.units.find(u=>u.id===id);if(typeof id!=='string'||blocked(this,p)||!valid(this,p,u))return false;";
const INSERT="\n    // TEXAS_Q_BUFFER199_NATIVE: a validated attack aims the original Q follow-up dash.\n    if(p.hero==='texas2'&&p.texas193?.qWindupUntil>this.t+1e-7)return O.intent.call(this,p.id,{...c,autoAttack199:false,hardLock200:false,target:id,p:{x:u.x,z:u.z}},...a);";
const NEW=OLD+INSERT;
const DELIVERED=Object.freeze({coreSHA256:'01840dd4b92431c3034a27ee05ff4287d29ce80264cc6e277fad4b29de2b8bd8',runtimeSHA256:'e4c98712115e1fa3a0cc40a39aa4cfb73e9d167d0110f71bff5af37501d74481'});
function unique(s,n){const a=s.indexOf(n);assert(a>=0&&s.indexOf(n,a+n.length)<0,'Unique Texas199 buffer boundary: '+n.slice(0,80));return a;}
function bounds(s){const a=unique(s,BEGIN),b=unique(s,END);assert(b>a);return{a,b};}
function transform(s,undo){const{a,b}=bounds(s),at=unique(s,OLD);assert(at>a&&at<b,'Texas exception must stay inside the original targeting199 authority');const installed=s.includes(MARKER);if(installed){unique(s,MARKER);assert(s.includes(NEW),'Reject a partial or altered Texas199 buffer exception');}if(undo&&!installed||!undo&&installed)return s;const from=undo?NEW:OLD,to=undo?OLD:NEW;unique(s,from);const out=s.replace(from,to);new vm.Script(out);assert.equal(out.replace(to,from),s,'Exact one-location Texas199 source inverse');return out;}
function patchCore(s){return transform(s,false);}
function stripCore(s){return transform(s,true);}
function inRuntime(s,fn){const r=A.browserCoreRange(s),body=s.slice(r.bodyStart,r.bodyEnd),next=fn(body),out=s.slice(0,r.bodyStart)+next+s.slice(r.bodyEnd);assert.equal(out.slice(0,r.bodyStart),s.slice(0,r.bodyStart));assert.equal(out.slice(r.bodyStart+next.length),s.slice(r.bodyEnd));new vm.Script(out);return out;}
const patchRuntime=s=>inRuntime(s,patchCore),stripRuntime=s=>inRuntime(s,stripCore);
module.exports={patchCore,stripCore,patchRuntime,stripRuntime,OLD,NEW,INSERT,MARKER,DELIVERED};
