'use strict';
// FX251-07. The key used to address a slot is not part of the hero's combat config.
// Reuse this resolver in the HUD, learning/aim hints, and each keyboard adapter.
const assert=require('node:assert/strict');

function clientKeys251(){
 function special251(id){return id==='talulah'||id==='chongyue'||id==='crownslayer';}
 function reserved251(code,lol){
   return /^(?:Arrow(?:Up|Down|Left|Right)|Tab|Escape|F10|KeyK|NumpadMultiply|(?:Digit|Numpad)[1-6])$/.test(code)||
    (lol?/^Key[AY]$/:/^Key[WASD]$/).test(code);
 }
 function resolve251(id,lol,k){
   const four=special251(id),shift=id==='amiya',normal=lol?['KeyQ','KeyW','KeyE']:['KeyQ','KeyE','KeyR'];
   const base=four?['KeyQ',lol?'KeyW':'Space','KeyR','KeyE']:shift&&lol?['KeyQ','KeyE','KeyR']:normal;
   // Existing bindings are never rewritten. Resolve only exceptions for the current loadout.
   const other=new Set([k.shop,k.recall,k.heal,k.console,k.notice,k.room,k.towerRange,k.beacon1512,k.summon0,k.summon1,k.lvlUp,k.lvlDown]);
   const shiftKey=lol&&(!k.amiyaShift1512||k.amiyaShift1512==='KeyG')?'KeyW':k.amiyaShift1512||'KeyG';
   if(shift)other.add(shiftKey);
   const skills=base.map((v,i)=>k['skill'+i]&&k['skill'+i]!==normal[i]?k['skill'+i]:v);
   const used=new Set(),allowed=x=>x&&/^[A-Za-z0-9]+$/.test(x)&&!reserved251(x,lol)&&!other.has(x)&&!used.has(x);
   // Keep custom inputs before any implicit special defaults (e.g. custom LOL R).
   const order=skills.map((_,i)=>i).sort((a,b)=>Number(skills[b]!==base[b])-Number(skills[a]!==base[a]));
   const free=(...first)=>[...first,...normal,...base,...'CVXURIEQYLMPOBHFNJTZ'.split('').map(x=>'Key'+x)].find(allowed);
   for(const i of order){
     const code=skills[i];
     if(!allowed(code))skills[i]=free(base[i]);
     used.add(skills[i]);
   }
   const s1=shift&&k.summon1===shiftKey?free('KeyC'):k.summon1;
   return {skills,summon:[k.summon0,s1],shiftKey};
 }
 function keyLayout251(id=hero?.key){
   // Include direct writes made through __ARK21.keys as well as Settings saves.
   let cache=keyLayout251.cache;
   if(cache&&cache.scheme===SET21.scheme){
     for(const name in KEYBINDS21)if(cache.keys[name]!==KEYBINDS21[name]){cache=null;break;}
   }else cache=null;
   if(!cache)cache=keyLayout251.cache={scheme:SET21.scheme,keys:{...KEYBINDS21},rows:new Map()};
   if(!cache.rows.has(id))cache.rows.set(id,resolve251(id,schemeIsLol21(),KEYBINDS21));
   return cache.rows.get(id);
 }
 function code251(i,id=hero?.key){return keyLayout251(id).skills[i]||'';}
 function label251(i,id=hero?.key){
   if(MOBILE_BOOT177)return (special251(id)?['Q','W','R','E']:['Q','E','R'])[i]||'';
   return keyLabel21(code251(i,id));
 }
 function auxLabel251(i,id=hero?.key){
   if(MOBILE_BOOT177)return ['F','G','H'][i];
   const code=i<2?keyLayout251(id).summon[i]:actionKey21('heal');
   return /^[A-Za-z0-9]+$/.test(code)?keyLabel21(code):'—';
 }
 function talKeys251(){
   const layout=keyLayout251('talulah');if(layout.adapter)return layout.adapter;
   const [q,w,r,extra]=layout.skills;
   return layout.adapter={q,w,extra,r};
 }
 function talLabel251(action){return label251({q:0,w:1,r:2,extra:3}[action],'talulah');}
 function shortcut251(code){return code==='Space'?'Space':keyLabel21(code);}
 function syncKeys251(u){
   const layout=keyLayout251(),recall=document.getElementById('recallButton');
   if(layout===u.keys251&&u.recall251===recall&&u.a251===u.aux[0].key&&u.b251===u.aux[1].key)return;
   u.keys251=layout;u.a251=u.aux[0].key;u.b251=u.aux[1].key;u.recall251=recall;
   for(let i=0;i<3;i++){
     const s=u.slots[i],key=label251(i),short=shortcut251(layout.skills[i]),name=SKILL_VFX_DATA[hero.key][i].name;
     s.btn.querySelector('kbd').textContent=key;
     s.btn.setAttribute('aria-label',key+' '+name);
     s.btn.setAttribute('aria-keyshortcuts',short);
     s.learn.title='学习 / 升级 '+name+'（Ctrl + '+key+'）';
     s.learn.setAttribute('aria-label',s.learn.title);
     s.learn.setAttribute('aria-keyshortcuts','Control+'+short);
     const a=u.aux[i],aux=auxLabel251(i);
     a.btn.querySelector('kbd').textContent=aux;
     a.btn.setAttribute('aria-label',aux+' '+a.name.textContent);
     a.btn.setAttribute('aria-keyshortcuts',shortcut251(i<2?layout.summon[i]:actionKey21('heal')));
   }
   const update=(button,action,desc)=>{
     if(!button)return;
     const key=keyLabel21(actionKey21(action)),cap=button.querySelector('kbd');
     if(cap)cap.textContent=key;
     button.title=desc+' / '+key;
     button.setAttribute('aria-label',button.title);
     button.setAttribute('aria-keyshortcuts',shortcut251(actionKey21(action)));
   };
   update(recall,'recall','回城 · 引导 5 秒，移动、攻击、施法或受击中断');
   const cancel=document.querySelector('#recallProgress small');
   if(cancel)cancel.textContent='Esc 取消 · 移动、攻击、施法或受击中断';
   update(u.top.querySelector('[data-tool="shop"]'),'shop','后勤补给');
   update(u.top.querySelector('[onclick*=".room()"]'),'room','联机编组');
   update(u.top.querySelector('[onclick*=".towers()"]'),'towerRange','塔范围');
   update(document.getElementById('prtsSelectRoom'),'room','联机编组');
 }
 function contexts251(){
   const names=id=>(special251(id)?[0,1,3,2]:[0,1,2]).map(i=>keyLabel21(code251(i,id))).join(' / ');
   return '普通技能 '+names('chen')+'　四技能 '+names('talulah')+'　阿米娅 '+names('amiya')+'，转形态 '+keyLabel21(keyLayout251('amiya').shiftKey);
 }
}
function patch(source){
 let raw=source;
 const once=(before,after)=>{
   const i=raw.indexOf(before);
   assert(i>=0&&raw.indexOf(before,i+before.length)<0,'FX251-07 anchor '+before.slice(0,68));
   raw=raw.slice(0,i)+after+raw.slice(i+before.length);
 };
 const all=(before,after)=>{
   assert(raw.includes(before),before);
   raw=raw.split(before).join(after);
 };
 const helpers=clientKeys251.toString().slice(clientKeys251.toString().indexOf('{')+1,-1);
 once('function keyConflict21(code,except){',helpers+'\nfunction keyConflict21(code,except){if(reserved251(code,schemeIsLol21())||code==="Space"&&!/^skill[012]$/.test(except))return "移动、视角或固定操作";');
 // Replace the old Amiya override in place. Shared skill keys must agree with
 // the early hotkey interceptors as well as the later bubble-phase dispatcher.
 const start=raw.indexOf('actionKey21=function(action){\n const base=amiyaActionKeyBase1512(action);'.replace('\n',raw.includes('actionKey21=function(action){\r\n')?'\r\n':'\n'));
 assert(start>=0);
 const stop=raw.indexOf('};',start);
 assert(stop-start<720&&stop>start&&raw.slice(start,stop).includes('amiyaShift1512'));
 once(raw.slice(start,stop+2),`actionKey21=function(action){
   if(/^skill[0-3]$/.test(action))return code251(Number(action[5]));
   if(action==='amiyaShift1512')return keyLayout251().shiftKey;
   if(action==='summon1')return keyLayout251().summon[1];
   return amiyaActionKeyBase1512(action);
 };`);
 once('const SKILL_LABEL=["Q","E","R"];','const SKILL_LABEL={get 0(){return label251(0)},get 1(){return label251(1)},get 2(){return label251(2)}};');
 once('if(tacticalTip>=0)tacticalTooltip()}function tacticalBeginAim','syncKeys251(u);if(tacticalTip>=0)tacticalTooltip()}function tacticalBeginAim');
 once('"<strong>"+sk.label+" · "+cfg.name','"<strong>"+label251(i)+" · "+cfg.name');
 once('"<b>"+sk.label+" · "+cfg.name','"<b>"+label251(i)+" · "+cfg.name');
 once('"左键 / 再按 "+sk.label+" 释放"','"左键 / 再按 "+label251(i)+" 释放"');
 once('label:s.label,name:SKILL_VFX_DATA[hero.key][i].name','label:label251(i),name:SKILL_VFX_DATA[hero.key][i].name');
 once('["KeyQ","KeyE","KeyR"].includes(e.code)','keyLayout251().skills.includes(e.code)');
 once('"Digit2","Digit3","Digit4"].includes(e.code))return;if(e.key===', '"Digit2","Digit3","Digit4"].includes(e.code)&&!["skill0","skill1","skill2","summon0","summon1","heal","shop","console"].some(k=>e.code===actionKey21(k)))return;if(e.key===');
 once('if(e.code==="KeyC"){if(itemCount','if(!LAN.active&&e.code==="KeyC"){if(itemCount');
 once('if(e.code===actionKey21("recall")){mapView=false','if(!LAN.active&&e.code===actionKey21("recall")){mapView=false');
 once('if(e.code==="KeyJ")showAllTowerRanges=!showAllTowerRanges;if(e.code==="KeyO")lanShow()', 'if(e.repeat||e.ctrlKey||e.altKey||e.metaKey)return;if(e.code===actionKey21("towerRange"))showAllTowerRanges=!showAllTowerRanges;if(e.code===actionKey21("room"))lanShow()');
 once("if(e.code==='Space'&&inputGuardScope155()){","if(e.code==='Space'&&inputGuardScope155()&&!keyLayout251().skills.includes(e.code)){");
 once('if(settingsCaptureKey21(e)){e.preventDefault();e.stopPropagation();return}', 'if(settingsCaptureKey21(e)){e.preventDefault();e.stopImmediatePropagation();return}');
 once('移动仍固定为 WASD / 方向键，鼠标左键普攻、右键取消，这些不参与修改。', "'+contexts251()+'");
 // Ordinary three-slot operators, including the two independent tooltip decorators.
 const widgets=raw.slice(raw.indexOf('function tooltip(i){const u=unit(),data=description(i)'),raw.indexOf('/* RELEASE201_TALULAH_HUD_KEYS_BEGIN */'));
 assert(widgets.length&&widgets.includes('logos195Action=action.kind;'));
 once(widgets,widgets.replaceAll("['Q','E','R'][i]","label251(i)"));
 once("label',['Q','E','R'][i]+' '+h.skills[i].name","label',label251(i)+' '+h.skills[i].name");
 once("if(k)k.textContent=['Q','E','R'][i];","if(k)k.textContent=label251(i);");
 once("uiPart173(tacticalUI.slots[i].btn,'kbd'),['Q','E','R'][i]","uiPart173(tacticalUI.slots[i].btn,'kbd'),label251(i)");
 // Four-slot controls share one physical mapping. Display order is 0,1,3,2.
 once("const keyName=i=>i===1&&four()?(scheme()==='lol'?'W':'空格'):i===3?'E':api.skill(hero,i).label;","const keyName=i=>label251(i);");
 once("const i=['KeyQ',scheme()==='lol'?'KeyW':'Space','KeyR','KeyE'].indexOf(e.code);","const i=keyLayout251().skills.indexOf(e.code);");
 once("if(!four()||e.isComposing||inputGuardEditable155(e))return false;","if(!four()||inputGuardComposing155(e)||inputGuardEditable155(e))return false;");
 once("notify21('E 在 1、5、9、13、17 级自动升级')","notify21(keyName(3)+' 在 1、5、9、13、17 级自动升级')");
 once("attribute(button,'aria-disabled',!!blocked);attribute(button,'aria-label',label);", "attribute(button,'aria-disabled',!!blocked);attribute(button,'aria-label',label);attribute(button,'aria-keyshortcuts',shortcut251(code251(i)));");
 once("x!=='Space'&&!/^Key[A-Z]$/.test(x)","!x||!/^[A-Za-z0-9]+$/.test(x)");
 once("if(lastScheme!==currentScheme()){adapter.configure(currentScheme());lastScheme=currentScheme();field.replaceChildren();","const b251=talKeys251(),sig251=b251;if(lastScheme!==sig251){adapter.configure(currentScheme(),b251);lastScheme=sig251;field.replaceChildren();");
 all("adapter.bindings[action]==='Space'?'空格':adapter.bindings[action].replace('Key','')","talLabel251(action)");
 once("（Ctrl+E 说明）","（Ctrl+'+key+' 说明）");
 once("if(!enabled||e.isComposing||editableFeedback201(e.target))return;const action=", "if(!enabled||inputGuardComposing155(e)||inputGuardEditable155(e))return;const action=");
 once("if(OP250_SPEC[k]?.extraSkill202) sk=\"<span>Q</span><span>空格</span><span>E</span><span>R</span>\";", "if(h.implemented!==false&&!h.disabled)sk=(special251(k)?[0,1,3,2]:[0,1,2]).map(i=>'<span>'+label251(i,k)+'</span>').join('');");
 once("['Q',SET21.scheme==='lol'?'W':'空格','E','R'][i]",'label251([0,1,3,2][i],key)');
 once("['Q','E','R'][index]","label251(index,key)");
 once("String.fromCharCode(70+k)","auxLabel251(k,selHeroKey)");
 all("['F','G'][index]","auxLabel251(index,C.selected||self?.hero||selHeroKey)");
 return raw;
}
module.exports={patch};
