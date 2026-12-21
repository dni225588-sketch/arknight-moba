// UI-221-01. The loader exists before the catalog is resolved. Keep the
// supplied mode/brief when available and never infer the user's control keys.
(() => {
  const install = () => {
    const loader = document.getElementById('deploymentLoad');
    if (!loader) return;
    const title = loader.querySelector('.loadCopy h1');
    const mode = loader.querySelector('.loadTag');
    const hint = loader.querySelector('#loadHint');
    if (hint && hint.textContent.includes('Y 回城')) {
      hint.textContent = '回城引导期间，移动、施法或受到伤害都会中断回城。可在设置中查看当前操作方案。';
    }
    const sync = () => {
      if (!loader.hasAttribute('data-mode149h')) {
        if (title && title.textContent === '切城 · 灰烬交汇') title.textContent = '灰烬交汇';
        if (mode && mode.textContent.includes('局域网 5V5')) mode.textContent = '正在确认作战区域';
        return;
      }
      const query = new URLSearchParams(location.search);
      if (mode) mode.textContent = mode.textContent.replace(/(\d+V\d+)\s*\/\s*\1$/i,'$1');
      let saved;
      try { saved = localStorage.getItem('ark-duel-art220'); } catch (_) {}
      const profile = query.get('mapArt184') || query.get('mapArt') || saved;
      if(loader.dataset.mode149h==='1V1' && profile!=='legacy183')document.documentElement.dataset.scenery221='duel';
      if(title && title.textContent.includes('圣堂遗迹') && profile==='laterano216')document.documentElement.dataset.scenery221='city';
      if (title && loader.dataset.mode149h === '1V1' && title.textContent.includes('机关直道') && profile !== 'legacy183') {
        title.textContent = '天律长廊';
      }
      if (title && title.textContent.includes('圣堂遗迹') && query.get('mapArt184') === 'laterano216') {
        title.textContent = '圣城之巅';
      }
    };
    sync();
    if (!loader.hasAttribute('data-mode149h')) {
      const observer = new MutationObserver(() => {observer.disconnect(); sync()});
      observer.observe(loader, {attributes:true, attributeFilter:['data-mode149h']});
    }
  };
  if (document.getElementById('deploymentLoad')) install();
  else document.addEventListener('DOMContentLoaded',install,{once:true});
})();
