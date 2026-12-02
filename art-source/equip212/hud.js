const activeEquipment194 = (() => {
  const aimRange = new Map(Object.entries({
    ward:16, controlWard:16, supportWard:16, farWard:50, redemption:40,
    vow:20, gunblade:20, rocket:4, mikael:20
  }));
  const byId = id => document.getElementById(id);
  const equipped = new Map(SHOP_ITEMS.map(item => [item.id, item]));
  const node = (tag, className) => Object.assign(document.createElement(tag), {className});
  const buttons = new Map();
  let root, group, more, caption, targetLayer, cancelButton, marker;
  let pending = null, gesture = null, expanded = false, selected = null, currentPlayer = null;
  let layoutAt = 0, layoutSize = '', layoutGeometry = '', lastAttackRect = null, signature = '';
  const mobile = () => MOBILE149O.enabled;
  const player = () => LAN.active ? LAN.me : null;
  const visible = el => el && !el.hidden && el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden';
  function openPanel() {
    return window.__HUD003_SHARED?.blocked() || shopEl?.classList.contains('open') ||
      (mobile() && MOBILE149O.portrait) ||
      ['matchBoard','costPanel147','mobileMore149o','hex206-choices','hex206-detail','hex206-aim-hint'].some(id => visible(byId(id)));
  }
  function rows(p) {
    const list = [];
    (p?.items || []).slice(0,6).forEach((id,slot) => {
      const item = equipped.get(id), kind = item?.effects160?.active;
      if (!kind) return;
      const cd = Math.max(0, Math.ceil(p.equipment160?.cooldowns?.[id] || 0));
      list.push({item, slot, kind, cd, disabled:!!cd || !p.alive && kind !== 'redemption'});
    });
    return list;
  }
  function cancel() {
    pending = gesture = null;
    if (!root) return;
    root.classList.remove('aiming194');
    document.documentElement.classList.remove('equipmentAim194');
    root.removeAttribute('title');
    targetLayer.hidden = marker.hidden = cancelButton.hidden = true;
    caption.textContent = '主动装备';
  }
  function setExpanded(value) {
    expanded = value;
    root?.classList.toggle('equipExpanded212',value);
    more?.setAttribute('aria-expanded',String(value));
  }
  function clear() {
    cancel();
    setExpanded(false);
    currentPlayer = selected = null;
    signature = layoutSize = '';
    if (root) root.hidden = true;
  }
  function ensure() {
    const host = mobile() ? document.body : document.querySelector('#combatDock .dockSkills');
    if (!host) return false;
    if (!root) {
      root = node('div','equipment212');
      root.id = 'dockActiveEquipment194';
      root.hidden = true;
      root.setAttribute('aria-label','主动装备栏');
      group = node('div','activeEquipmentButtons194');
      caption = node('span','activeEquipmentCaption194');
      caption.textContent = '主动装备';
      more = node('button','');
      more.type = 'button'; more.id = 'equipmentMore212'; more.textContent = '•••';
      more.setAttribute('aria-label','展开或收起其他主动装备');
      more.setAttribute('aria-expanded','false');
      const toggleMore = () => {cancel(); setExpanded(!expanded);};
      more.addEventListener('click', e => {e.stopPropagation(); toggleMore();});
      // Secondary touches need pointerup: browsers synthesize a click only
      // for the primary finger, which may already own the movement stick.
      more.addEventListener('pointerup', e => {if(e.pointerType==='touch'&&!e.isPrimary){consume(e);toggleMore();}});
      root.append(group,caption,more);
      cancelButton = node('button','');
      cancelButton.type = 'button'; cancelButton.id = 'equipmentCancel212';
      cancelButton.addEventListener('pointerdown', e => e.stopPropagation());
      cancelButton.addEventListener('pointerup', e => {if(e.pointerType==='touch'&&!e.isPrimary){consume(e);cancel();}});
      cancelButton.addEventListener('click', () => cancel());
      marker = node('div',''); marker.id = 'equipmentPoint212'; marker.setAttribute('aria-hidden','true');
      targetLayer = node('div',''); targetLayer.id = 'equipmentTarget212'; targetLayer.setAttribute('aria-hidden','true');
      document.body.append(targetLayer,marker,cancelButton);
      targetLayer.hidden = marker.hidden = cancelButton.hidden = true;
    }
    if (root.parentElement !== host) {cancel(); setExpanded(false); host.append(root); layoutAt = 0;}
    return true;
  }
  function consume(e) {if (e.cancelable) e.preventDefault(); e.stopImmediatePropagation();}
  function rowFor(slot,id) {return rows(player()).find(r => r.slot === slot && r.item.id === id && !r.disabled);}
  function fresh(row) {return player()?.id === currentPlayer && !openPanel() && rowFor(row.slot,row.item.id);}
  function fire(row,point,target) {
    if (!fresh(row) || !Number.isFinite(point?.x) || !Number.isFinite(point?.z)) return false;
    const cmd = {type:'item160', slot:row.slot, p:{x:point.x,z:point.z}};
    if (target != null) cmd.target = target;
    cancel(); setExpanded(false);
    const result = lanCmd(cmd);
    Promise.resolve(result).then(r => {
      if (r === false || r?.accepted === false) tacticalNotice('当前无法使用该装备');
    }, () => tacticalNotice('装备指令未送达'));
    return result;
  }
  function arm(row) {
    cancel();
    pending = {owner:player().id,id:row.item.id,slot:row.slot,kind:row.kind};
    document.documentElement.classList.add('equipmentAim194');
    root.classList.add('aiming194');
    const ally = row.kind === 'vow' || row.kind === 'mikael';
    const action = ally ? '选择友方干员' : row.kind === 'gunblade' ? '选择敌方干员' : '选择施放位置';
    caption.textContent = '选择目标';
    cancelButton.textContent = row.item.name + ' · ' + action + '　× 取消';
    cancelButton.setAttribute('aria-label','取消' + row.item.name + '瞄准');
    root.title = action + '；右键或 Esc 取消';
    targetLayer.hidden = cancelButton.hidden = false;
    return pending;
  }
  // Positions in the authoritative map plane, using the current render canvas
  // bounds even when the desktop viewport is letterboxed or CSS-scaled.
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), hit = new THREE.Vector3();
  function ground(e) {
    const r = mapCanvas.getBoundingClientRect();
    if (!r.width || !r.height) return null;
    ndc.set((e.clientX-r.left)*2/r.width-1,1-(e.clientY-r.top)*2/r.height);
    camera.updateMatrixWorld(); ray.setFromCamera(ndc,camera);
    return ray.ray.intersectPlane(groundPlane,hit) ? {x:hit.x,z:hit.z} : null;
  }
  function commit(point) {
    const p = player(), a = pending;
    if (!p || !a || a.owner !== p.id || !point) return cancel();
    const row = rowFor(a.slot,a.id);
    if (!row || openPanel()) return cancel();
    let target = null;
    const hostile = a.kind === 'gunblade';
    if (hostile || a.kind === 'vow' || a.kind === 'mikael') {
      let best = 4;
      for (const u of [p,...(LAN.snapshot?.units || [])]) {
        if (!u.alive || u.visible===false || !(u.hero || u.kind === 'hero')) continue;
        if (hostile ? u.team===p.team : u.team!==p.team) continue;
        if (a.kind==='vow' && u.id===p.id || Math.hypot(u.x-p.x,u.z-p.z)>20.001) continue;
        const d = Math.hypot(u.x-point.x,u.z-point.z);
        if (d <= best) {best = d; target = u;}
      }
      if (!target) {tacticalNotice(hostile?'请选择范围内的可见敌方干员':'请选择范围内的友方干员'); gesture = null; return;}
    }
    return fire(row,target || point,target?.id);
  }
  function mark(point) {
    if (!point) return;
    const s = worldToScreen(point.x,0,point.z);
    marker.hidden = false; marker.style.left = s.x + 'px'; marker.style.top = s.y + 'px';
  }
  function start(e,button) {
    if (e.button !== 0 || gesture || MOBILE149O.aim) return;
    const row = rowFor(Number(button.dataset.slot),button.dataset.item);
    if (!row || !fresh(row)) return;
    consume(e); ensureAudio();
    selected = row.slot;
    if (!aimRange.has(row.kind)) {fire(row,player()); update(); return;}
    arm(row);
    if (mobile()) {
      gesture = {pointer:e.pointerId,x:e.clientX,y:e.clientY,dragged:false};
      // Keep the pressed button in place until release, even when it is a
      // secondary slot. Android implicitly captures touch on this element.
    } else setExpanded(false);
  }
  function makeButton(row) {
    const b = node('button','equipSlot212'); b.type = 'button';
    const img = node('img',''); img.alt = ''; img.draggable = false;
    const key = node('kbd',''), cd = node('output',''), name = node('span','equipName212');
    b.append(img,key,cd,name);
    b.addEventListener('pointerdown',e => start(e,b));
    b.addEventListener('click',e => {
      if (e.detail !== 0 || e.pointerType) return;
      const r = rowFor(Number(b.dataset.slot),b.dataset.item);
      if (!r || !fresh(r)) return;
      ensureAudio();
      if (aimRange.has(r.kind)) arm(r); else fire(r,player());
    });
    return b;
  }
  function updateSlots(list) {
    for (const [slot,b] of buttons) if (!list.some(r => r.slot === slot)) {buttons.delete(slot); b.remove();}
    let primary = list.find(r => r.slot === selected) || list[0];
    if (!player().alive) primary = list.find(r => r.kind === 'redemption') || primary;
    let nextSecondary = 0;
    for (const r of list) {
      let b = buttons.get(r.slot);
      if (!b) {b=makeButton(r); buttons.set(r.slot,b); group.append(b);}
      const img=b.firstElementChild, key=img.nextElementSibling, cd=key.nextElementSibling;
      if (img.getAttribute('src') !== r.item.icon) img.src=r.item.icon;
      key.textContent=String(r.slot+1); cd.textContent=String(r.cd); cd.hidden=!r.cd;
      b.lastElementChild.textContent=r.item.name; b.disabled=r.disabled;
      b.dataset.slot=String(r.slot); b.dataset.item=r.item.id;
      b.dataset.primary=String(r === primary); b.style.order=String(r.slot);
      if (r !== primary) {
        b.style.setProperty('--equipment-row212',(nextSecondary%3)*50+'px');
        b.style.setProperty('--equipment-col212',-Math.floor(nextSecondary/3)*54+'px');
        nextSecondary++;
      }
      b.title=r.item.name+' · '+(r.slot+1)+(aimRange.has(r.kind)?' · 选择目标':'');
      b.setAttribute('aria-label',r.item.name+(r.cd?' · 冷却 '+r.cd+' 秒':''));
      b.setAttribute('aria-keyshortcuts',String(r.slot+1));
    }
    more.hidden=list.length<2 || !mobile();
    if (list.length<2) setExpanded(false);
    group.style.setProperty('--active-equipment-columns194',list.length>3?'2':'1');
  }
  const obstacleSelector = '#mobileControls149o button,#talulah202-preview-hud .t202-wrap,#mobileMinimap149o,#emote001-button,#hex206-dock,#mobileBeacon1512,#playerMobileResources194';
  function placeMobile(count) {
    const now = performance.now(), key = [innerWidth,innerHeight,hero.key,count>1,player().alive,skillPts].join('/');
    if (gesture || layoutSize===key && now<layoutAt) return;
    layoutSize=key; layoutAt=now+800;
    const attack=byId('mobileAttack149o');
    if (visible(attack)) lastAttackRect=attack.getBoundingClientRect();
    const a=lastAttackRect || {left:innerWidth-108,right:innerWidth-22,top:innerHeight-112,bottom:innerHeight-26,width:86};
    const size=Math.round(Math.max(44,Math.min(60,a.width*.59))),width=count>1?size+44+4:size;
    root.style.setProperty('--equipment-size212',size+'px');
    const obstacleRects=[];
    for (const b of document.querySelectorAll(obstacleSelector)) if (visible(b)) obstacleRects.push(b.getBoundingClientRect());
    const geometry = key+'|'+obstacleRects.map(r=>[Math.round(r.x),Math.round(r.y),Math.round(r.width),Math.round(r.height)].join(',')).join(';');
    if (geometry===layoutGeometry) return;
    layoutGeometry=geometry;
    const idealX=a.right-(a.width-size)*.22-width,idealY=a.top-size-7;
    let best=null;
    // The preferred slot hugs the outer side of the attack button. Reposition
    // around different operator wheels, learn buttons and notches if needed.
    for (let y=Math.max(8,Math.floor(innerHeight*.22));y<=innerHeight-size-8;y+=8) {
      for (let x=Math.max(8,Math.floor(innerWidth*.44));x<=innerWidth-width-8;x+=8) {
        const overlap = obstacleRects.some(r=>x<r.right+3&&x+width>r.left-3&&y<r.bottom+3&&y+size>r.top-3);
        const score = (x-idealX)**2+(y-idealY)**2+(overlap?1e7:0);
        if (!best || score<best.score) best={x,y,score};
      }
    }
    const box=best||{x:Math.max(0,innerWidth-width-8),y:Math.max(0,idealY)};
    root.style.setProperty('--equipment-x212',box.x+'px'); root.style.setProperty('--equipment-y212',box.y+'px');
    root.style.setProperty('--equipment-width212',width+'px');
    root.style.setProperty('--equipment-list-y212',Math.max(6,Math.min(innerHeight-166,box.y-55))+'px');
    root.style.setProperty('--equipment-list-x212',Math.max(4,box.x-128)+'px');
  }
  function update() {
    if (!ensure()) return;
    const p=player();
    if (!p || openPanel()) {if(!root.hidden || pending) clear(); return;}
    if (currentPlayer!==p.id) {clear(); currentPlayer=p.id;}
    const list=rows(p);
    if (!list.length) {if(!root.hidden || pending) clear(); return;}
    root.hidden=false;
    if (pending && !list.some(r=>r.slot===pending.slot&&r.item.id===pending.id&&!r.disabled)) cancel();
    const sig=[p.id,hero.key,p.alive,mobile(),gesture?'press':selected,...list.map(r=>[r.slot,r.item.id,r.cd].join('/'))].join('|');
    if (sig!==signature && !gesture) {signature=sig;updateSlots(list);}
    if (mobile()) placeMobile(list.length);
  }
  function thumbPoint(e) {
    const g=gesture;
    const dx=e.clientX-g.x,dy=e.clientY-g.y;
    if (Math.hypot(dx,dy)>10) g.dragged=true;
    return g.dragged ? mobileRangePoint149o(player(),dx,dy,cameraBasis(),aimRange.get(pending.kind),66) : null;
  }
  function overCancel(e) {
    const r=cancelButton.getBoundingClientRect();
    return e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom;
  }
  window.addEventListener('pointermove',e=>{
    if (!pending) return;
    if (gesture?.pointer===e.pointerId) {consume(e); if(player()) mark(thumbPoint(e));}
    else if (!gesture && !mobile() && (e.target===targetLayer||e.target===mapCanvas)) mark(ground(e));
  },true);
  window.addEventListener('pointerup',e=>{
    if (gesture?.pointer!==e.pointerId) return;
    consume(e);
    if (!pending || !player() || overCancel(e)) return cancel();
    const point=thumbPoint(e); gesture=null; setExpanded(false);
    if (point) commit(point);
    update();
  },true);
  window.addEventListener('pointercancel',e=>{if (gesture?.pointer===e.pointerId) cancel();},true);
  window.addEventListener('pointerdown',e=>{
    if ((!pending&&!expanded) || root?.contains(e.target)) return;
    if (e.target===cancelButton) return;
    if (pending && e.button===2) {consume(e);cancel();setExpanded(false);return;}
    if (e.target.closest?.('#mobileStick149o')) return;
    if (gesture) return;
    if (pending && e.button===0 && (e.target===targetLayer || e.target===mapCanvas || e.target.closest?.('#respawnWait'))) {
      consume(e); commit(ground(e)); return;
    }
    cancel(); setExpanded(false);
  },true);
  window.addEventListener('keydown',e=>{
    if (e.key==='Escape' && (pending||expanded)) {consume(e);cancel();setExpanded(false);}
    else if (pending && /^Key[QWERFGT]$|^Space$/.test(e.code)) cancel();
  },true);
  window.addEventListener('blur',()=>{cancel();setExpanded(false);});
  document.addEventListener('visibilitychange',()=>{if (document.hidden) {cancel();setExpanded(false);}});
  const originalUse=useItem160;
  useItem160=function(slot) {
    // The existing mobile shop closes before dispatch; enter the same
    // confirmation flow here so a touch never uses stale mouse coordinates.
    if (mobile()) {
      update();
      const row=rows(player()).find(r=>r.slot===slot&&!r.disabled);
      if (!row || !fresh(row)) return false;
      ensureAudio();
      if (aimRange.has(row.kind)) {selected=slot;arm(row);update();return true;}
      return fire(row,player());
    }
    cancel(); return originalUse.apply(this,arguments);
  };
  const previousHud=tacticalHudUpdate;
  tacticalHudUpdate=function(){const result=previousHud.apply(this,arguments);update();return result;};
  const previousClear=combatClear;
  combatClear=function(){clear();return previousClear.apply(this,arguments);};
  return {update,clear,state:()=>({visible:!!root&&!root.hidden,slots:rows(player()).map(r=>({slot:r.slot,id:r.item.id,kind:r.kind,cooldown:r.cd,disabled:r.disabled})),pending:pending&&{...pending},expanded})};
})();
window.__ACTIVE_EQUIPMENT194=Object.freeze(activeEquipment194);
