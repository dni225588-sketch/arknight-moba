// VERDANT184_PROFILE_BEGIN
// Append after the existing settings wrappers, before initClient23().
// The art profile is fixed for this page. Changing a preference never rebuilds
// the running map or edits its authoritative layout, collision or match state.
const MAP_ART184 = (() => {
  const storageKey = 'ark-map-art184';
  const queryKey = 'mapArt184';
  const profiles = Object.freeze({
    verdant184: Object.freeze({
      id: 'verdant184', label: MAP.layout185 ? '新绘 · 圣堂遗迹' : '新绘 · 苍翠圣堂',
      description: MAP.layout185 ? '灰石庭院、残墙柱廊与白色圣城远景。' : '青苔林地、白石金边道路与浅青绿色河道。'
    }),
    legacy183: Object.freeze({
      id: 'legacy183', label: '旧版 · 白庭竞技场',
      description: '保留本次改造前的地图美术。'
    })
  });
  const valid = id => typeof id === 'string' && Object.hasOwn(profiles, id);
  const stored = () => {
    try {
      const id = localStorage.getItem(storageKey);
      return valid(id) ? id : null;
    } catch (_) { return null; }
  };
  let override = null;
  try {
    const params = new URLSearchParams(location.search);
    const requested = params.get(queryKey) || params.get('mapArt');
    if (valid(requested)) override = requested;
  } catch (_) { /* A blocked URL API still leaves the default usable. */ }
  const savedAtBoot = stored();
  const active = override || savedAtBoot || 'verdant184';
  let selected = active;
  let persisted = true;
  const source = override ? 'url' : savedAtBoot ? 'storage' : 'default';

  function status() {
    if (!persisted) return '浏览器未允许保存；可用“重新载入”在本次网址应用。';
    if (selected !== active) return '已保存。重新载入后生效；当前对局不会重建场景。';
    return profiles[active].description + (source === 'url' ? ' 当前网址指定此版本。' : '');
  }

  function syncControls() {
    if (typeof document === 'undefined') return;
    for (const node of document.querySelectorAll('[data-map-art184-select]')) node.value = selected;
    for (const node of document.querySelectorAll('[data-map-art184-status]')) node.textContent = status();
    for (const node of document.querySelectorAll('[data-map-art184-apply]')) node.disabled = selected === active;
  }

  function url(id = selected, base = location.href) {
    if (!valid(id)) throw new TypeError('Unknown map art profile: ' + id);
    const result = new URL(base, location.href);
    result.searchParams.delete('mapArt');
    result.searchParams.set(queryKey, id);
    return result.href;
  }

  function select(id) {
    if (!valid(id)) return false;
    selected = id;
    try { localStorage.setItem(storageKey, id); persisted = true; }
    catch (_) { persisted = false; }
    syncControls();
    window.dispatchEvent(new CustomEvent('ark-map-art184-change', {
      detail: { active, selected, pending: selected !== active, persisted }
    }));
    return true;
  }

  // Also usable by a standalone map-art preview: MAP_ART184.mount(element).
  function mount(container) {
    if (!container?.appendChild) return null;
    const previous = container.querySelector('[data-map-art184-row]');
    if (previous) { syncControls(); return previous; }
    const row = document.createElement('div');
    row.className = 'st21row';
    row.dataset.mapArt184Row = '';
    const title = document.createElement('span');
    title.textContent = '地图美术';
    const controls = document.createElement('span');
    controls.className = 'st21segwrap';
    const chooser = document.createElement('select');
    chooser.dataset.mapArt184Select = '';
    chooser.setAttribute('aria-label', '地图美术版本');
    chooser.style.cssText = 'min-height:36px;max-width:100%;padding:6px 10px;font:inherit;color:inherit;background:var(--panel,#eef2ee);border:1px solid currentColor;border-radius:2px';
    for (const profile of Object.values(profiles)) {
      const option = document.createElement('option');
      option.value = profile.id;
      option.textContent = profile.label;
      chooser.appendChild(option);
    }
    chooser.value = selected;
    chooser.addEventListener('change', () => select(chooser.value));
    const apply = document.createElement('button');
    apply.type = 'button';
    apply.className = 'st21seg';
    apply.dataset.mapArt184Apply = '';
    apply.textContent = '重新载入';
    apply.title = '重新载入游戏以应用地图美术；会离开当前对局';
    apply.disabled = selected === active;
    apply.addEventListener('click', () => location.assign(url(selected)));
    const note = document.createElement('em');
    note.dataset.mapArt184Status = '';
    note.setAttribute('role', 'status');
    note.textContent = status();
    controls.append(chooser, apply);
    row.append(title, controls, note);
    container.appendChild(row);
    return row;
  }

  function renderSettings() {
    return mount(document.getElementById('settings21General'));
  }

  return Object.freeze({
    version: 184, storageKey, queryKey, profiles, active, source,
    get selected() { return selected; },
    get pending() { return selected !== active; },
    get persisted() { return persisted; },
    isNew: () => active === 'verdant184',
    select, url, mount, renderSettings
  });
})();

// A small read-only renderer hook; both choices use the same MAP / Match.
function mapArt184() { return MAP_ART184.active; }
window.MAP_ART184 = MAP_ART184;
window.mapArt184 = mapArt184;
if (typeof settingsRenderGeneral21 === 'function') {
  const mapArtSettingsBase184 = settingsRenderGeneral21;
  settingsRenderGeneral21 = function () {
    const result = mapArtSettingsBase184.apply(this, arguments);
    MAP_ART184.renderSettings();
    return result;
  };
}
// VERDANT184_PROFILE_END
