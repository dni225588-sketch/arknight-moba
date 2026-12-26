'use strict';

// Candidate W-recast audio for __HERO_AUDIO194. Input must be a viewer-filtered
// authoritative snapshot. No installed game or original file is modified.
const clamp = n => Math.max(0, Math.min(1, Number.isFinite(Number(n)) ? Number(n) : 1));
function makeTalulahAudio202({ clips, volume = () => 1, maxSeen = 512 }) {
  if (!clips || !Number.isInteger(maxSeen) || maxSeen < 1) throw Error('invalid audio configuration');
  const seen = new Set(), tags = new Set();
  let lastApi = null, lastTime = -Infinity;
  function reset() {
    if (lastApi) for (const tag of tags) lastApi.cancel(tag);
    seen.clear(); tags.clear(); lastApi = null; lastTime = -Infinity;
  }
  function observe(snapshot, fresh, a) {
    if (!snapshot || !Number.isFinite(snapshot.time)) return;
    if (snapshot.time < lastTime) reset(); lastTime = snapshot.time;
    const units = new Map((snapshot.units || []).map(u => [u.id, u]));
    const events = snapshot.events || [];
    for (const e of fresh || []) {
      if (e?.type !== 'talulah202' || e.phase !== 'wSlash' || e.id == null || seen.has(e.id)) continue;
      const caster = units.get(e.from);
      if (caster?.hero !== 'talulah' || caster.visible === false || !Number.isFinite(e.x) || !Number.isFinite(e.z)) continue;
      seen.add(e.id); while (seen.size > maxSeen) seen.delete(seen.values().next().value);
      lastApi = a; const level = clamp(volume()); if (level <= 0) continue;
      const tag = `talulah202:w:${e.from}:${e.life ?? 0}:${e.id}`;
      tags.add(tag); while (tags.size > maxSeen) tags.delete(tags.values().next().value);
      if (clips.bsnakeAttack) a.request('bsnakeAttack', e, { at: { x: e.x, z: e.z }, volume: .31 * level, tag: tag + ':swing', cancelTag: tag });
      // W hits precede the wSlash summary in the same authority tick. Match
      // slot, caster, time and visible target; never guess hidden impacts.
      if (!clips.bsnakeImpact || !Number.isFinite(e.time) || !(e.targets > 0)) continue;
      const targets = new Set();
      for (const h of events) {
        const victim = units.get(h.to);
        if (h.type !== 'hit' || h.from !== e.from || h.slot !== 1 || Math.abs(h.time - e.time) > 1e-6 || !victim || victim.visible === false || !Number.isFinite(h.x) || !Number.isFinite(h.z) || !((h.n || 0) > 0 || (h.absorbed171 || 0) > 0) || targets.has(h.to)) continue;
        targets.add(h.to);
        a.request('bsnakeImpact', h, { at: { x: h.x, z: h.z }, volume: .29 * level, tag: tag + ':impact:' + h.to, cancelTag: tag });
        if (targets.size >= Math.min(3, e.targets)) break;
      }
    }
  }
  return { hero: 'talulah', clips, observe, reset };
}
module.exports = { makeTalulahAudio202 };
