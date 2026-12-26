'use strict';
// node tools/test-buttons224-match.cjs u11 [pc-prts|mobile-prts]
// UI-224-01/02/03 against the UI-223-u9 training flow. Do not inject into the served game, edit the match
// clock, create actors, move the camera independently, or hide HUD elements.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname,'..');
const { chromium } = require(path.join(root,'tools/browser-dependencies.cjs'));
const W = require(path.join(root,'tools/workflow.cjs'));
const [tag, only] = process.argv.slice(2);
const groups = ['pc-prts','mobile-prts'];
assert(/^u[1-9]\d*$/.test(tag) && (only === undefined || groups.includes(only)) && process.argv.length <= 4,
  'Usage: node tools/test-buttons224-match.cjs u11 [pc-prts|mobile-prts]');
const read = file => JSON.parse(fs.readFileSync(file));
const info = read(path.join(root, '.local/ui221', tag + '.json'));
assert(info.tag === tag && info.game === '.local/ui221/' + tag + '/game' && info.preview && !info.formalRelease);
const ctx = W.context(root, info);
const game = path.join(root, info.game);
assert.equal(ctx.meta.game,info.game);
assert.equal(W.fileHash(path.join(root, info.source)),info.sourceSHA256);
assert.equal(W.fileHash(path.join(root, info.inventory)),info.inventorySHA256);
for (const f of ['moba_single.html','assets-manifest.json','lan-config.json','assets/'+ctx.meta.runtime,'assets/'+ctx.meta.bootstrap]) {
  assert.equal(W.fileHash(path.join(game,f)),ctx.inventory.files[f].sha256,f);
}
const manifest = read(path.join(game, 'assets-manifest.json'));
const mapId = 'prts-duel149h', art = 'laterano216', origin = 'https://buttons224.invalid';
const map = read(path.join(game, 'lan-config.json')).maps17[mapId].map;
const original = read(path.join(root,'docs/releases/MAP-220-d3-source.json'));
assert.equal(W.sha(JSON.stringify(map)), original.mapArt.duelSHA256);
assert.equal(W.sha(JSON.stringify(map.solids23)), original.mapArt.duelSolidsSHA256);
const output = path.join(root, 'reports/ui221', tag, 'buttons-match');
const harnessSHA256 = W.fileHash(__filename);

async function localAssets(page, report) {
  const top = { 'moba_single.html': 'text/html;charset=utf-8', 'editor-map.js': 'text/javascript', 'assets-manifest.json': 'application/json' };
  await page.route('**/*', async route => {
    try {
      const url = new URL(route.request().url());
      if (url.origin !== origin) return await route.abort();
      const file = decodeURIComponent(url.pathname.slice(1)) || 'moba_single.html';
      const key = file.slice(7);
      const contentType = Object.hasOwn(top, file) ? top[file] :
        file.startsWith('assets/') && Object.hasOwn(manifest, key) && manifest[key].mime;
      if (!contentType) {
        if (file.startsWith('api/')) return await route.fulfill({ json: {} });
        if (file.startsWith('assets/')) report.errors.push('Missing ' + file);
        return await route.fulfill({ status: 404, body: '' });
      }
      const body = await fs.promises.readFile(path.join(game, file));
      if (file === 'assets/' + ctx.meta.runtime) report.actualRuntime = W.sha(body);
      if (file === 'moba_single.html') report.actualHTML = W.sha(body);
      if (file===ctx.meta.summonerIcons?.flash || file===ctx.meta.summonerIcons?.ignite)
        (report.iconRequests??={})[file]=W.sha(body);
      await route.fulfill({ contentType, body });
    } catch (e) {
      if (!page.isClosed()) report.errors.push(e.message);
      await route.abort().catch(() => {});
    }
  });
}

async function enter(page, report, capture) {
  const press = async selector => {
    const button = page.locator(selector);
    await button.waitFor({ state: 'visible', timeout: 85000 });
    if (report.mobile) await button.tap({ timeout: 85000 });
    else await button.click({ timeout: 85000 });
  };
  await page.goto(report.url, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__LOAD_UI?.failed || document.querySelector('[data-scheme-pick21="ark"]') ||
    (window.__V23?.ready && !window.__LOAD_UI?.blocking));
  const scheme = '[data-scheme-pick21="ark"]';
  if (await page.locator(scheme).isVisible()) await press(scheme);
  await page.waitForFunction(() => window.__LOAD_UI?.failed || (window.__V23?.ready && !window.__LOAD_UI?.blocking));
  const fail = await page.evaluate(() => window.__LOAD_UI?.failed && document.querySelector('#err')?.textContent);
  assert(!fail, fail);
  assert.equal(report.actualRuntime, report.runtimeSHA256);
  assert.equal(report.actualHTML, report.htmlSHA256);
  const card = '[data-map17="' + mapId + '"]';
  if (await page.locator(card).isVisible()) await press(card);
  assert.equal(await page.locator(card).getAttribute('aria-pressed'), 'true');
  report.menu = await page.evaluate(() => ({
    studio: window.__STUDIO157.state(), theme: window.__UI20.theme, classes: document.documentElement.className,
    mobile: document.documentElement.classList.contains('mobile149o'), profile: window.MAP_ART184.active,
    scene: window.__DUEL220?.art, selected: document.querySelector('[data-map17][aria-pressed="true"] b')?.textContent
  }));
  assert.equal(report.menu.studio.map, mapId);
  assert.equal(report.menu.studio.teamSize, 1);
  assert.equal(report.menu.studio.solids, map.solids23.length);
  assert.equal(report.menu.profile, art);
  assert.equal(report.menu.scene, art);
  assert.equal(report.menu.mobile, report.mobile);
  assert.equal(report.menu.theme, report.theme);
  assert(report.menu.classes.split(/\s+/).includes('ui221'));
  await press('#trainingEntry176');
  await page.waitForFunction(() => window.__TRAINING176_UI?.state().active && !window.__LOAD_UI?.blocking &&
    !document.querySelector('#matchDeployment:not([hidden])') && !document.querySelector('#select')?.getClientRects().length,
  null, { timeout: 155000 });
  await page.waitForFunction(()=>window.__BUTTONS224?.state().enabled && window.__PRESENTATION.music().playing && document.getElementById('hallTrack223').paused,null,{timeout:25000});
  await checkedAction(page,report,'#trainingMinions176');
  await page.waitForFunction(() => window.__TRAINING176_UI.state().training.controls.minions === true);
  await capture('00-training.png', await panelBounds(page,['#trainingPanel176','#trainingClose176','#trainingMinions176']));
  await checkedAction(page,report,'#trainingClose176');
  await page.waitForFunction(() => !window.__TRAINING176_UI.state().open && window.__V23.test.match().t > 5.5);
}

// Visible rectangles check real control sizes and center hit tests. Screenshots
// still need human inspection for text, styling and projected-world occlusion.
async function panelBounds(page, selectors) {
  const rects = await page.evaluate(selectors => selectors.map(selector => {
    const el = document.querySelector(selector);
    if (!el?.getClientRects().length) return {selector,visible:false};
    const {x,y,width,height} = el.getBoundingClientRect();
    const style = getComputedStyle(el);
    const center = document.elementFromPoint(x+width/2,y+height/2);
    return {selector,x,y,width,height,visible:style.visibility==='visible' && style.opacity!=='0' && width>0 && height>0,
      inside:x>=-1 && y>=-1 && x+width<=innerWidth+1 && y+height<=innerHeight+1,
      hit:!!center && el.contains(center),font:style.fontSize};
  }),selectors);
  for (const r of rects) assert(r.visible && r.inside,'Invisible or offscreen '+JSON.stringify(r));
  return rects;
}

async function inspectHUD(page, mobile) {
  const controls = mobile ? [
    '#mobileSkill0','#mobileSkill1','#mobileSkill2','#mobileAttack149o',
    '#mobileShop149o','#mobileMenu149o','#mobileMinimap149o','#mobileStick149o'
  ] : ['#tacticalTop .tacticalTools button[data-tool="shop"]','#prtsReport','#prtsMore summary',
    '#combatDock .skillAction','#combatDock .auxSlot button'];
  controls.push('#matchSummary');
  const rects=await panelBounds(page,[...controls,'#dockAvatar','#dockName','#dockLevel','#dockHpFill']);
  for (const rect of rects.slice(0,controls.length)) assert(rect.hit,'Covered HUD control '+rect.selector);
  const info=await page.evaluate(mobile => {
    const text = selector=>document.querySelector(selector)?.textContent.trim();
    const slots = [...document.querySelectorAll(mobile?'#mobileControls149o .mobileSkill149o':'#combatDock .skillSlot')]
      .filter(el=>el.getClientRects().length).map(el=>{
        const key = el.querySelector(mobile?'.mobileLabel149o':'kbd');
        const img = el.querySelector('img');
        return {key:key?.textContent.trim(),loaded:!!img?.naturalWidth};
      });
    return {name:text('#dockName'),level:text('#dockLevel'),hp:text('#dockHp'),slots,
      accent:getComputedStyle(document.documentElement).getPropertyValue('--u-accent').trim()};
  },mobile);
  assert(info.name && info.level && info.hp && info.accent);
  assert(info.slots.length>=3 && info.slots.every(s=>s.key&&s.loaded),'Missing skill icons or bindings');
  return {rects,...info};
}

async function checkedAction(page,report,selector,expected=1,el=page.locator(selector),position) {
  await el.waitFor({state:'visible',timeout:16000});
  const state=()=>page.evaluate(()=>{
    const { count,last,enabled,level,active }=window.__BUTTONS224.state();
    const { playing, volume }=window.__PRESENTATION.music();
    return { count,last,enabled,level,active,playing,volume,hall:window.__PRESENTATION.hall().playing };
  });
  const before=await state();
  const params={timeout:16000,...(position?{position}:{})};
  if(report.mobile) await el.tap(params); else await el.click(params);
  // Include synthetic click fallback and delayed feedback in each individual sample.
  await page.waitForTimeout(report.mobile?370:185);
  const after=await state(),delta=after.count-before.count;
  report.actions.push({selector,before,after,delta,expected});
  if(expected==='optional-preview')assert(delta===0||delta===1,'Slider caused multiple sounds');
  else assert.equal(delta,expected,selector+' expected '+expected+' cue(s), observed '+delta);
  if(delta)assert(after.last,selector+' missing last cue');
  assert(before.playing&&after.playing&&!before.hall&&!after.hall,selector+' disturbed background music');
  assert.equal(after.volume,before.volume,selector+' changed game volume');
  return after;
}

async function testPanels(page, report, capture) {
  const mobile=report.mobile;
  const click=(selector,expected=1)=>checkedAction(page,report,selector,expected);
  const wait=async (selector,visible=true)=>page.locator(selector).waitFor({state:visible?'visible':'hidden',timeout:10000});
  const paths=report.panels={};
  await click(mobile?'#matchSummary':'#prtsReport');
  await wait('#matchBoard');
  await wait('#scoreRows [data-score-id156="local23"]');
  paths.score={input:mobile?'tap-summary':'click-report',rows:await page.locator('#scoreRows [data-score-id156]').count(),
    subtitle:await page.locator('#scoreSubtitle').textContent(),
    bounds:await panelBounds(page,['#matchBoard','#scoreClose','#scoreRows'])};
  await capture('03-score.png',paths.score);
  assert.equal(await page.locator('#scoreClose .shortcut221').isVisible(),!mobile);
  assert.equal(paths.score.rows,2);
  await click('#scoreClose');
  await wait('#matchBoard',false);
  paths.score.closed=true;

  await click(mobile?'#mobileShop149o':'#tacticalTop .tacticalTools button[data-tool="shop"]');
  await wait('#shop.open .storeClose');
  const card='#shop .storeGrid .storeCard';
  await wait(card+':first-child');
  const count=await page.locator(card).count();
  assert(count>0);
  const item=await page.locator(card+' b').first().textContent();
  paths.shop={input:mobile?'tap-shop':'click-shop',count,item,
    bounds:await panelBounds(page,['#shop','.storeTabs .storeClose','#shopSearch160','#storeDetail'])};
  await capture('04-shop.png',paths.shop);
  assert.equal(await page.locator('#shop .storeClose .shortcut221').isVisible(),!mobile);
  await click('#shopSearch160',0);
  await page.locator('#shopSearch160').fill(item);
  await page.waitForFunction(({item,card})=>document.querySelector('#shopSearch160')?.value===item &&
    [...document.querySelectorAll(card+' b')].some(el=>el.textContent===item),{item,card},{timeout:8000});
  paths.shop.filtered=await page.locator(card).count();
  assert(paths.shop.filtered>0 && (count===1 || paths.shop.filtered<count));
  const target=page.locator(card).filter({has:page.getByText(item,{exact:true})}).first();
  const selectedID=await target.getAttribute('data-item');
  await checkedAction(page,report,card+'[data-item="'+selectedID+'"]',1,target);
  await page.waitForFunction(id=>document.querySelector('#shop .storeCard.selected')?.dataset.item===id,selectedID,{timeout:8000});
  assert((await page.locator('#storeDetail').innerText()).includes(item));
  await capture('05-shop-item.png',{item,selectedID,filtered:paths.shop.filtered});
  await page.locator('#shopSearch160').fill('');
  await click('#shop .storeClose');
  await wait('#shop.open',false);
  paths.shop.closed=true;

  const general='#settings21 [data-tab21=general]', toggle='#buttonSound224', volume='#buttonLevel224', close='#settings21 .st21x';
  const settings=async expected=>{
    if(mobile){
      await click('#mobileMenu149o',expected);
      await wait('#mobileMore149o');
      await click('#mobileMore149o [data-mobile-action=settings]',expected);
    }else{
      await click('#prtsMore summary',expected);
      await click('#prtsMore .settingsToggle21',expected);
    }
    await wait(close);
    await click(general,expected);
    await wait('#settings21General');
    await wait(toggle);
    if(expected)await wait(volume);
  };
  await settings(1);
  paths.settings={input:mobile?'touch-menu':'terminal-menu',
    bounds:await panelBounds(page,['#settings21 .st21box',close,general])};
  await capture('06-settings.png',paths.settings);
  if(!mobile){
    await click('#settings21 [data-tab21=keys]');
    await wait('#settings21 [data-tab21=keys].on');
    await click(general);
    await wait(toggle);
  }
  const checkbox=page.locator(toggle), slider=page.locator(volume);
  assert(await checkbox.isChecked());
  const disabled=await click(toggle,0);
  assert(!disabled.enabled&&!await checkbox.isChecked());
  await capture('07-muted.png',disabled);
  await click(close,0);
  await wait('#settings21',false);
  await click('#matchSummary',0);
  await wait('#matchBoard');
  await click('#scoreClose',0);
  await wait('#matchBoard',false);
  await settings(0);
  assert(!await checkbox.isChecked());
  const enabled=await click(toggle);
  assert(enabled.enabled&&await checkbox.isChecked());
  await wait(volume);
  await slider.scrollIntoViewIfNeeded();
  const r=await slider.boundingBox();
  assert(r?.width>35&&r?.height>0,'Missing volume control');
  const x=r.width*(enabled.level>50 ? 0.25 : 0.75);
  const adjusted=await checkedAction(page,report,volume,'optional-preview',slider,{x,y:r.height/2});
  assert(adjusted.level>0&&adjusted.level<=100&&adjusted.level!==enabled.level,'Volume control did not change the sound level');
  assert.equal(Number(await slider.inputValue()),adjusted.level);
  paths.settings.sound={disabled,enabled,adjusted};
  await capture('08-volume.png',adjusted);
  const done=await click(close);
  assert.equal(done.level,adjusted.level);
  await wait('#settings21',false);
  paths.settings.closed=true;
  assert(await page.evaluate(()=>window.__TRAINING176_UI.state().active));
  await wait(mobile?'#mobileAttack149o':'#combatDock .dockSkills');
}

async function verifySummoners(page,report,capture) {
  assert(ctx.meta.summonerIcons, 'Missing summoner icon metadata');
  const icons=report.summonerIcons={};
  const keys=['flash','ignite'];
  for(const [index,key] of keys.entries()){
    const button=report.mobile ? '#mobileSummon'+index : '#combatDock .dockAux .auxSlot button';
    const el=page.locator(button).nth(report.mobile?0:index);
    await el.waitFor({state:'visible',timeout:15000});
    const file=ctx.meta.summonerIcons[key].replace(/^\.?\//,'');
    const entry=ctx.inventory.files[file];
    assert(entry && manifest[file.slice(7)]?.sha256===entry.sha256,'Summoner asset missing '+file);
    assert.equal(W.fileHash(path.join(game,file)),entry.sha256);
    const state=await el.evaluate(async (b,mobile)=>{
      const img=b.querySelector('img');
      await img.decode();
      const {x,y,width,height}=img.getBoundingClientRect(), hit=document.elementFromPoint(x+width/2,y+height/2);
      const name=mobile?b.querySelector('.mobileLabel149o'):b.closest('.auxSlot').querySelector('small');
      const visible=img.checkVisibility({checkOpacity:true,checkVisibilityCSS:true}) &&
        width>=16 && height>=16 && x>=0 && y>=0 && x+width<=innerWidth+1 && y+height<=innerHeight+1;
      return {src:img.currentSrc||img.src,decoded:img.complete&&img.naturalWidth>0&&img.naturalHeight>0,
        intrinsic:[img.naturalWidth,img.naturalHeight],label:name?.textContent.trim(),
        visible,hit:b.contains(hit),bounds:{x,y,width,height}};
    },report.mobile);
    icons[key]={index,file,sha256:entry.sha256,requestSHA256:report.iconRequests?.[file],...state};
    assert.equal(state.src,origin+'/'+file,'Wrong HUD icon '+key);
    assert.equal(icons[key].requestSHA256,entry.sha256,'Unexpected response body '+key);
    assert.equal(state.label,index===0?'闪现':'引燃','Unexpected summoner order');
    assert(state.visible&&state.hit&&state.decoded,'Invalid HUD icon '+JSON.stringify(icons[key]));
  }
  assert.notEqual(icons.flash.sha256,icons.ignite.sha256);
  await capture('09-summoners.png',icons);
}

// Exercise the native pointer handlers. Read back the live knob position and
// audio state, including any trailing compatibility click after touchend.
async function testGestures(page,report,capture) {
  const mobile=report.mobile;
  const summary=report.gestures=[];
  const read=selector=>page.locator(selector).evaluate(el=>{
    const knob=el.querySelector('.mobileStickKnob149o')?.getBoundingClientRect();
    const game=window.__PRESENTATION.music();
    return {...window.__BUTTONS224.state(),at:performance.now(),owner:el.dataset.pointerOwner188,
      held:el.matches(':active,.pressed149o'),knob:knob&&{x:knob.x,y:knob.y},
      playing:game.playing,volume:game.volume,hall:window.__PRESENTATION.hall().playing};
  });
  const input=mobile?await page.context().newCDPSession(page):null;
  const touch=(type,point)=>input.send('Input.dispatchTouchEvent',{type,touchPoints:point?[{...point,id:1}]:[]});
  const hold=async(selector,stick=false)=>{
    const expected=stick?0:1;
    const [rect]=await panelBounds(page,[selector]);
    assert(rect.hit,'Gesture control is covered '+selector);
    const p={x:Math.round(rect.x+rect.width/2),y:Math.round(rect.y+rect.height/2)};
    if(!mobile)await page.mouse.move(p.x,p.y);
    const before=await read(selector);
    const record={selector,method:stick?'touch-drag':mobile?'touch-hold':'mouse-hold',before,expected,p};
    summary.push(record);
    if(mobile)await touch('touchStart',p);else await page.mouse.down();
    try {
      if(stick){
        for(let i=1;i<=4;i++){
          await touch('touchMove',{x:p.x+9*i,y:p.y-5*i});
          await page.waitForTimeout(35);
        }
      }
      await page.waitForTimeout(stick?170:510);
      record.held=await read(selector);
      await capture(stick?'11-stick.png':'10-held.png',{selector,point:p,held:record.held});
    } finally {
      if(mobile)await touch('touchEnd');else await page.mouse.up();
    }
    await page.waitForTimeout(410);
    record.after=await read(selector);
    const {held,after}=record;
    record.delta=after.count-before.count;
    report.actions.push(record);
    assert.equal(held.count-before.count,expected,selector+' unexpected feedback while held');
    assert.equal(record.delta,expected,selector+' duplicate feedback on release');
    assert(!held.failure&&!after.failure&&after.active===0,selector+' audio cleanup');
    if(mobile)assert(held.owner&&!after.owner,'Touch capture failed '+selector);
    if(stick){
      assert(Math.hypot(held.knob.x-before.knob.x,held.knob.y-before.knob.y)>15,'No joystick movement');
      assert(Math.hypot(after.knob.x-before.knob.x,after.knob.y-before.knob.y)<2,'Joystick did not return');
    }else assert.equal(after.last,'combat');
    for(const value of [before,held,after]){
      assert(value.playing&&!value.hall&&value.enabled);
      assert.equal(value.volume,report.gameplayMusic.game.volume);
    }
  };
  if(mobile){
    try {
      await hold('#mobileAttack149o');
      await hold('#mobileStick149o',true);
    } finally {await input.detach()}
  }else{
    const slot='#combatDock .dockSkills .skillSlot:first-child ';
    const skill=slot+'.skillAction';
    await checkedAction(page,report,slot+'.skillLearn');
    await page.locator(skill+':not(.unlearned)').waitFor({state:'visible',timeout:12000});
    await hold(skill);
  }
}

async function runGroup(browser, name) {
  const [device, theme] = name.split('-'), mobile = device === 'mobile';
  const viewport = mobile ? { width: 920, height: 440 } : { width: 1440, height: 850 };
  const dir = path.join(output, name);
  fs.mkdirSync(dir, { recursive: true });
  const report = { schema: 1, previewId: ctx.meta.previewId, requirements: ['UI-224-01','UI-224-02','UI-224-03'], actions: [], tag, at: new Date().toISOString(), device, theme, mobile, viewport,
    browser: browser.version(), environment: 'Headless Edge with local assets. Mobile is a touch viewport emulation only.',
    url: origin + '/?map=' + mapId + '&mapArt184=' + art + '&mobile=' + Number(mobile) + '&expTest=1',
    method: 'Normal training entry. Browser-dispatched mouse events or emulated touch on visible controls. Count sound events before and after each action. No action, unit or timer edits. Headless Edge launched with --mute-audio.',
    harnessSHA256, htmlSHA256:ctx.inventory.files['moba_single.html'].sha256, fingerprint: ctx.fp, runtimeSHA256: ctx.fp.runtimeSHA256, mapArt: ctx.meta.mapArt,
    shots: [], errors: [], passed: false, visualReview: 'pending' };
  console.log('Starting', name);
  const page = await browser.newPage({ viewport, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1, serviceWorkers: 'block' });
  page.setDefaultTimeout(110000);
  page.on('pageerror', e => report.errors.push(e.message));
  page.on('console', m => {
    if (m.type() === 'error' && /THREE\.WebGLProgram|VALIDATE_STATUS|shader\s+error|GL_INVALID/i.test(m.text())) report.errors.push(m.text());
  });
  const capture = async (file, view) => {
    const bytes = await page.screenshot({ path: path.join(dir, file), timeout: 20000 });
    report.shots.push({ file, sha256: W.sha(bytes), view });
  };
  try {
    await localAssets(page, report);
    await enter(page, report, capture);
    report.hardware = await page.evaluate(() => {
      for (const canvas of document.querySelectorAll('canvas')) {
        if (canvas.clientWidth < innerWidth * .72) continue;
        const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
        if (!gl) continue;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        return { renderer: ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),
          buffer: [gl.drawingBufferWidth, gl.drawingBufferHeight] };
      }
    });
    await page.waitForFunction(()=>document.getElementById('hallTrack223').paused&&window.__PRESENTATION.music().playing,null,{timeout:12000});
    report.gameplayMusic=await page.evaluate(()=>({main:window.__PRESENTATION.hall(),game:window.__PRESENTATION.music()}));
    assert(report.gameplayMusic.game.playing&&!report.gameplayMusic.main.playing);
    report.hud = await inspectHUD(page, mobile);
    await capture('01-spawn.png',report.hud);
    await testPanels(page,report,capture);
    report.afterMusic=await page.evaluate(()=>({main:window.__PRESENTATION.hall(),game:window.__PRESENTATION.music()}));
    assert(report.afterMusic.game.playing && !report.afterMusic.main.playing && !report.afterMusic.game.error);
    assert.equal(report.afterMusic.game.volume,report.gameplayMusic.game.volume,'Button volume changed game volume');
    assert.equal(report.afterMusic.main.level,report.gameplayMusic.main.level,'Button volume changed hall volume');
    assert(report.hardware?.renderer && !/swiftshader|llvmpipe|software|microsoft basic render|\bwarp\b/i.test(report.hardware.renderer),
      'Hardware WebGL was not confirmed');
    assert.deepEqual(report.errors, []);
    await verifySummoners(page,report,capture);
    await testGestures(page,report,capture);
    assert.deepEqual(report.errors, []);
    report.passed = true;
  } catch (e) {
    report.failure = e.stack;
    console.error(name, e.message);
    await capture('failure.png').catch(err => report.errors.push(err.message));
    process.exitCode = 1;
  } finally {
    fs.writeFileSync(path.join(dir, 'browser.json'), JSON.stringify(report, null, 2) + '\n');
    console.log(name, report.passed, report.actions.length,dir);
    await page.close();
  }
}

async function run() {
  const browser = await chromium.launch({ channel: 'msedge', headless: true,
    args: ['--mute-audio', '--no-first-run', '--disable-sync', '--disable-component-update'] });
  try {
    const queue = only ? [only] : groups.slice();
    // Keep input and storage isolated in one browser context per viewport.
    // Limited concurrency avoids excessive simultaneous asset loads on one machine.
    const concurrency = Number(process.env.UI224_JOBS || '2');
    assert(Number.isInteger(concurrency) && concurrency >= 1 && concurrency <= 6);
    await Promise.all(Array.from({length:Math.min(queue.length,concurrency)},async () => {
      while (queue.length) await runGroup(browser,queue.shift());
    }));
  } finally { await browser.close(); }
}
run().catch(e => { process.exitCode = 1; console.error(e); });
