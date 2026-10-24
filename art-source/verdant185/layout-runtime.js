// VERDANT_LAYOUT185_BEGIN
// Catalog selection owns geometry. This module only exposes layout identity
// and the rigid highground transform for renderers and diagnostics.
(() => {
  'use strict';
  const id = 'sanctuary-forest-185', legacyId = 'summoners-rift-14-1';
  const current = () => typeof MAP === 'object' ? MAP : null;
  function isExpanded(map = current()) {
    return !!map && (map.id === id || map.id === 'custom-' + id || map.sourceMapId157 === id)
      && map.layout185?.id === id;
  }
  function highgroundOffset(team, map = current()) {
    const p = isExpanded(map) && map.layout185?.baseTranslations?.[team];
    return p ? { x: p.x, z: p.z } : { x: 0, z: 0 };
  }
  window.MAP_LAYOUT185 = Object.freeze({
    id, legacyId, name: '圣堂遗迹 · 5V5（扩展版）', isExpanded, highgroundOffset,
    inspect() {
      const map = current();
      return { id: map?.id || null, expanded: isExpanded(map),
        width: (map?.halfX || map?.half || 0) * 2,
        length: (map?.halfZ || map?.half || 0) * 2,
        sourceId: map?.sourceMapId157 || map?.id || null,
        mapSelectionOwnsCollision: true,
        cosmeticProfileChangesGeometry: false };
    }
  });
})();
// VERDANT_LAYOUT185_END
