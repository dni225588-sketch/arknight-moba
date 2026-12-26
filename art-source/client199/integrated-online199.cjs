'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm');
const DEFAULT_CLOUD='http://152.175.241.151';
const OLD_RESOLVER="function lobbyEndpoint199(){try{return sessionStorage.getItem('ark_endpoint199')||'';}catch{return '';}}";
function installState(cloud){
 'use strict';
 const KEY='ark_integrated_online199',NATIVE='https://appassets.androidplatform.net/__cloud199';
 function native(){const n=window.__ARK_NATIVE_CLOUD199;return location.origin==='https://appassets.androidplatform.net'&&n?.endpoint===NATIVE?n:null;}
 function origin(value){const u=new URL(String(value).trim());if(!['http:','https:'].includes(u.protocol)||u.username||u.password)throw Error('请输入有效的服务器地址');if(location.protocol==='https:'&&u.protocol==='http:'&&!(native()&&u.origin===cloud))throw Error('当前客户端仅支持内置云服务器，或使用 HTTPS 地址');return u.origin;}
 let preference={mode:'cloud'};try{const p=JSON.parse(localStorage.getItem(KEY)||'null');if(p&&['cloud','local','custom'].includes(p.mode)){if(p.mode==='custom')p.origin=origin(p.origin);preference=p;}}catch{}
 if(native()&&preference.mode!=='cloud')preference={mode:'cloud'};
 let offline=!!native()&&new URLSearchParams(location.search).get('client199')==='offline',transitions=0,localVerified=false,keepTimer=0,keepAbort=null;
 const mode=()=>preference.mode,target=()=>mode()==='local'?location.origin:mode()==='custom'?preference.origin:location.protocol==='https:'&&!native()?location.origin:cloud;
 function identity(){return offline?'offline:'+location.origin:(mode()==='local'?'local:':'remote:')+target();}
 function transport(){if(offline||mode()==='local')return '';const value=target();if(native()&&value===cloud)return NATIVE;return value===location.origin?'':value;}
 function active(){return !!(transitions||LAN.room||LAN.active||LAN.token||window.__CLOUD_LOBBY199?.status().watching);}
 function begin(){transitions++;window.dispatchEvent(new CustomEvent('ark-online-lock199'));let done=false;return()=>{if(done)return;done=true;transitions--;window.dispatchEvent(new CustomEvent('ark-online-lock199'));};}
 function clearSessions(){for(const k of ['ark_lan','ark_watch199'])try{sessionStorage.removeItem(k);}catch{}}
 function guardSessions(){for(const k of ['ark_lan','ark_watch199']){try{const value=JSON.parse(sessionStorage.getItem(k)||'null');if(value&&value.endpoint199!==identity())sessionStorage.removeItem(k);}catch{try{sessionStorage.removeItem(k);}catch{}}}}
 function setMode(next,address){if(!['cloud','local','custom'].includes(next))throw Error('联机模式无效');if(active())throw Error('请先退出当前房间，再切换联机模式');if(native()&&next!=='cloud')throw Error('手机内置云联机和离线作战可直接使用；局域网主机模式仅电脑端提供');const p=next==='custom'?{mode:next,origin:origin(address)}:{mode:next};if(p.mode==='custom'&&p.origin===cloud)p.mode='cloud';clearSessions();if(LAN.source){LAN.source.close();LAN.source=null;}preference=p;try{localStorage.setItem(KEY,JSON.stringify(p));sessionStorage.removeItem('ark_endpoint199');}catch{}window.dispatchEvent(new CustomEvent('ark-online-mode199'));return identity();}
 function enableCloud(){if(!offline)return;if(active())throw Error('请先退出当前离线对局');offline=false;clearSessions();const u=new URL(location.href);u.searchParams.set('client199','cloud');history.replaceState(null,'',u.href);}
 async function keepalive(){if(native()||location.protocol!=='http:'||!['localhost','127.0.0.1','[::1]'].includes(location.hostname))return;const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),5000);keepAbort=ctl;try{const r=await fetch(location.origin+'/api/status',{cache:'no-store',signal:ctl.signal});if(r.ok){const j=await r.json(),old=localVerified;localVerified=j.publicMode===false&&typeof j.build==='string'&&j.build.startsWith('ark-moba-release-');if(old!==localVerified)window.dispatchEvent(new CustomEvent('ark-online-native199'));}}catch{}finally{clearTimeout(timer);if(keepAbort===ctl)keepAbort=null;}}
 function startKeepalive(){if(native()||location.protocol!=='http:'||!['localhost','127.0.0.1','[::1]'].includes(location.hostname)||keepTimer)return;keepalive();keepTimer=setInterval(keepalive,30000);}
 window.addEventListener('pagehide',()=>{clearInterval(keepTimer);keepTimer=0;keepAbort?.abort();});window.addEventListener('pageshow',startKeepalive);startKeepalive();
 function fromAddress(value){const u=value?origin(value):location.origin;return u===cloud?setMode('cloud'):u===location.origin?setMode('local'):setMode('custom',u);}
 window.__INTEGRATED_ONLINE199=Object.freeze({mode,target,identity,transport,native:()=>!!native(),offline:()=>offline,enableCloud,begin,localVerified:()=>localVerified,active,setMode,fromAddress,guardSessions,status:()=>({mode:mode(),target:target(),transport:transport(),identity:identity(),native:!!native(),offline,transitions,localVerified,localKeepaliveActive:!!keepTimer})});
 guardSessions();
}
function installUi(){
 'use strict';
 const O=window.__INTEGRATED_ONLINE199;
 const style=document.createElement('style');style.id='integratedOnlineStyle199';style.textContent='#onlineModes199{display:flex;align-items:center;gap:8px;padding:10px 0;flex:none}#onlineModes199 button{padding:8px 14px;border:1px solid #496269;background:#223a42;color:#e8eeeb;font:12px Microsoft YaHei,sans-serif;cursor:pointer}#onlineModes199 button[aria-pressed=true]{background:#d7c28e;color:#17262b;border-color:#d7c28e}#onlineModes199 small{margin-left:auto;color:#91aaa9;font-size:10px}#onlineAdvanced199{margin-top:16px;border-top:1px solid #344951;padding-top:9px;color:#91aaa9;font-size:11px}#onlineAdvanced199 summary{cursor:pointer;padding:4px 0}#onlineAdvanced199 .cloudEndpoint199{margin-top:8px}html #lanPanel[data-online-mode199=cloud] #hostConnect13{display:none!important}@media(max-height:500px){#onlineModes199{padding:5px 0}#onlineModes199 button{padding:5px 10px}}';document.head.appendChild(style);
 function menu(){const b=document.getElementById('prtsSelectRoom');if(b){const t=[...b.childNodes].find(n=>n.nodeType===3);if(t)t.nodeValue='联机大厅 ';b.title='进入游戏内云端大厅，创建房间、加入好友或观战';}}
 function mount(){menu();const panel=document.getElementById('lanPanel');if(!panel)return;panel.dataset.onlineMode199=O.mode();let nav=document.getElementById('onlineModes199');if(!nav){nav=document.createElement('nav');nav.id='onlineModes199';nav.setAttribute('aria-label','联机方式');nav.innerHTML='<button id="onlineCloud199">云端联机</button><button id="onlineLocal199">局域网</button><small>好友作战 · 独立观战席</small>';panel.querySelector('.roomHeader')?.after(nav);for(const [id,value]of [['onlineCloud199','cloud'],['onlineLocal199','local']])document.getElementById(id).onclick=()=>{try{O.setMode(value);}catch(e){lanNotice(e.message);}};}
  for(const [id,value]of [['onlineCloud199','cloud'],['onlineLocal199','local']]){const b=document.getElementById(id);b.setAttribute('aria-pressed',String(O.mode()===value));b.disabled=O.active()||(value==='local'&&O.native());b.hidden=value==='local'&&O.native();}
  const address=document.getElementById('cloudEndpoint199');if(address){address.value=O.target();address.disabled=O.native();const row=address.closest('.cloudEndpoint199');if(row&&!row.closest('#onlineAdvanced199')){const details=document.createElement('details');details.id='onlineAdvanced199';details.innerHTML='<summary>高级服务器设置</summary>';row.before(details);details.appendChild(row);}const apply=document.getElementById('cloudEndpointApply199');if(apply)apply.disabled=O.native()||O.active();}
 }
 const lobby=lanLobby;lanLobby=function(){const r=lobby.apply(this,arguments);mount();return r;};
 const init=prtsInit12;prtsInit12=function(){const r=init.apply(this,arguments);menu();return r;};
 const show=lanShow;lanShow=function(){try{O.enableCloud();}catch(e){lanNotice(e.message);return;}return show.apply(this,arguments);};
 const resume=lanResume;lanResume=async function(){O.guardSessions();if(O.offline())return;const finish=O.begin();try{return await resume.apply(this,arguments);}finally{finish();}};
 const roomRequest=roomRequest8;roomRequest8=async function(){const finish=O.begin();try{return await roomRequest.apply(this,arguments);}finally{finish();}};
 window.addEventListener('ark-online-mode199',()=>{const p=document.getElementById('lanPanel');if(p&&!p.hidden)lanLobby();else mount();});
 window.addEventListener('ark-online-lock199',mount);window.addEventListener('ark-online-native199',()=>{if(O.mode()==='local'&&!document.getElementById('lanPanel')?.hidden)lanLobby();});
 menu();
}
function one(s,a,b,label){const i=s.indexOf(a);assert(i>=0&&s.indexOf(a,i+a.length)<0,'Unique integrated online anchor: '+(label||a.slice(0,70)));return s.slice(0,i)+b+s.slice(i+a.length);}
function edits(cloud){return[
 ["includes(location.hostname)&&!endpoint();","includes(location.hostname);"],
 ["return localStorage.getItem(UI20.key)||(localStorage.getItem(\"ark-champion23\")", "return localStorage.getItem(UI20.key)||((location.protocol==='http:'&&['localhost','127.0.0.1','[::1]'].includes(location.hostname)&&['prts','industrial','champion'].includes(new URLSearchParams(location.search).get('clientTheme199')))?new URLSearchParams(location.search).get('clientTheme199'):'')||(localStorage.getItem(\"ark-champion23\")"],
 ["const CLOUD='http://152.175.241.151',STORE='ark_watch199';","const CLOUD="+JSON.stringify(cloud)+",STORE='ark_watch199';"],
 [OLD_RESOLVER,"function lobbyEndpoint199(){const o=window.__INTEGRATED_ONLINE199;if(o)return o.transport();const n=window.__ARK_NATIVE_CLOUD199;if(location.origin==='https://appassets.androidplatform.net'&&n?.endpoint==='https://appassets.androidplatform.net/__cloud199')return new URLSearchParams(location.search).get('client199')==='offline'?'':n.endpoint;return location.origin==="+JSON.stringify(cloud)+"?'':location.protocol==='https:'?location.origin:"+JSON.stringify(cloud)+";}"],
 ["function persistEndpoint(endpoint){try{if(endpoint)sessionStorage.setItem('ark_endpoint199',endpoint);else sessionStorage.removeItem('ark_endpoint199');}catch{}}","function persistEndpoint(endpoint){window.__INTEGRATED_ONLINE199.fromAddress(endpoint);}"],
 ["if(location.protocol==='https:'&&u.protocol==='http:')throw Error('HTTPS 页面无法连接 HTTP，请直接打开云端地址');","if(location.protocol==='https:'&&u.protocol==='http:'&&!(window.__INTEGRATED_ONLINE199.native()&&u.origin==="+JSON.stringify(cloud)+"))throw Error('当前客户端仅支持内置云服务器，或使用 HTTPS 地址');"],
 [" function renderLobby(){\n"," function renderLobby(){\n  S.publicMode=true;\n"],
 ["if(LAN.room||location.protocol==='file:'){stopPoll();","if(LAN.room||location.protocol==='file:'||window.__INTEGRATED_ONLINE199.mode()==='local'){stopPoll();"],
 ["const dev=roomDevControl101;roomDevControl101=function(){return S.publicMode?'':dev.apply(this,arguments);};","const dev=roomDevControl101;roomDevControl101=function(){return window.__INTEGRATED_ONLINE199.mode()==='local'?(window.__INTEGRATED_ONLINE199.localVerified()?dev.apply(this,arguments):''):S.publicMode?'':dev.apply(this,arguments);};"],
 ["async function enterPlayer(action,data){if(LAN.token||LAN.active)","async function enterPlayer(action,data){const finish=window.__INTEGRATED_ONLINE199.begin();try{if(LAN.token||LAN.active)"],
 ["stopPoll();lanConnect();lanLobby();}","stopPoll();lanConnect();lanLobby();}finally{finish();}}"],
 ["async function enterWatch(data){if(LAN.token||LAN.active)","async function enterWatch(data){const finish=window.__INTEGRATED_ONLINE199.begin();try{if(LAN.token||LAN.active)"],
 ["activateWatch(value);}","activateWatch(value);}finally{finish();}}"],
 ["async function hostInfo13(){if(location.protocol===\"file:\")return;","async function hostInfo13(){if(location.protocol===\"file:\"||(location.origin==='https://appassets.androidplatform.net'&&new URLSearchParams(location.search).get('client199')==='offline'))return;"],
 ["JSON.stringify({token:W.token,code:W.code,delay:W.delay,focus:W.focus})","JSON.stringify({token:W.token,code:W.code,delay:W.delay,focus:W.focus,endpoint199:window.__INTEGRATED_ONLINE199.identity()})"]
 ];}
const STATE_BEGIN='/* INTEGRATED_ONLINE199_STATE_BEGIN */',STATE_END='/* INTEGRATED_ONLINE199_STATE_END */',UI_BEGIN='/* INTEGRATED_ONLINE199_UI_BEGIN */',UI_END='/* INTEGRATED_ONLINE199_UI_END */';
function blocks(cloud){return{state:STATE_BEGIN+'\n('+installState.toString()+')('+JSON.stringify(cloud)+');\n'+STATE_END+'\n',ui:UI_BEGIN+'\n('+installUi.toString()+')();\n'+UI_END+'\n'};}
function cloudValue(o={}){const u=new URL(o.cloudOrigin||DEFAULT_CLOUD);assert(['http:','https:'].includes(u.protocol)&&!u.username&&!u.password&&u.pathname==='/');return u.origin;}
function stripRuntime(source,options={}){if(!source.includes(STATE_BEGIN))return source;const cloud=cloudValue(options),b=blocks(cloud);let s=one(one(source,b.ui,''),b.state,'');for(const[a,v]of edits(cloud).reverse())s=one(s,v,a);const old='JSON.stringify({token:LAN.token,id:LAN.id})',next='JSON.stringify({token:LAN.token,id:LAN.id,endpoint199:window.__INTEGRATED_ONLINE199.identity()})';assert.equal(s.split(next).length,3);return s.replaceAll(next,old);}
function patchRuntime(source,options={}){const cloud=cloudValue(options);if(source.includes(STATE_BEGIN)){assert.equal(patchRuntime(stripRuntime(source,options),options),source);return source;}let s=source;for(const[a,v]of edits(cloud))s=one(s,a,v);const old='JSON.stringify({token:LAN.token,id:LAN.id})',next='JSON.stringify({token:LAN.token,id:LAN.id,endpoint199:window.__INTEGRATED_ONLINE199.identity()})';assert.equal(s.split(old).length,3);s=s.replaceAll(old,next);const b=blocks(cloud);s=one(s,'// Same-origin by default; a stored explicit endpoint also drives player SSE.',b.state+'// Same-origin by default; a stored explicit endpoint also drives player SSE.');s=one(s,'window.__EXPANSION.ready=true;',b.ui+'window.__EXPANSION.ready=true;');new vm.Script(s);return s;}
module.exports={patchRuntime,stripRuntime,installState,installUi,DEFAULT_CLOUD,STATE_BEGIN};
