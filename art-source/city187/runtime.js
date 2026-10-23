// CITY187_RUNTIME_BEGIN
// Cosmetic-only composition. Authoritative layout, Navigator and combat state
// remain owned by the existing selected map, including its three base gates.
const cityBuildBase187 = buildArena160;
buildArena160 = function () {
  // Cached ground materials can survive a map/profile switch. Disable their
  // shared cosmetic uniform before the legacy builder sees the next map.
  if (typeof citySetSurfaceEnabled187 === 'function') citySetSurfaceEnabled187(false);
  if (typeof citySetBoardEnabled188 === 'function') citySetBoardEnabled188(false);
  const result = cityBuildBase187.apply(this, arguments);
  if (!cityActive187()) return result;
  const root = mapDecor.getObjectByName('卡西米尔竞技场 / stadium');
  if (!root) throw Error('City187: selected arena root missing');
  const boundary = cityBoundary187(root);
  const surfaces = citySurfaces187(root);
  const jungle = cityJungle188(root);
  cityBoard188(root);
  const batches = (boundary?.drawCalls || 0) + (surfaces?.drawCalls || 0) + (jungle?.drawCalls || 0);
  if (batches > 8) throw Error('City187: static art batch budget exceeded: ' + batches);
  root.userData.city187 = {
    revision: 'native-sanctuary-city187', mode: CITY187.mode,
    mapId: MAP.id, drawCalls: batches,
    triangles: (boundary?.triangles || 0) + (surfaces?.triangles || 0) + (jungle?.triangles || 0),
    collisionChanged: false, decorativeOnly: true, perFrameWork: false,
    preservedLegacyMap: 'summoners-rift-14-1'
  };
  CITY187.lastReport = root.userData.city187;
  buildArena160.mini = null;
  if (typeof TACTICAL163 !== 'undefined') TACTICAL163.base = null;
  return result;
};
Object.assign(buildArena160, cityBuildBase187);
// CITY187_RUNTIME_END
