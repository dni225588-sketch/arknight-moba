'use strict';
// Render-only calibration. The caller supplies the existing Spine runtime and
// MODEL_HEIGHT153.chen; no character statistics or navigation are modified.
function calibrateTalulahModel202({ spine, models, reference }) {
  if (!spine?.Skeleton || !models || !reference || !reference.expansion1517 ||
      !(reference.height > 0) || !(reference.scale > 0)) {
    throw new Error('Talulah calibration requires the expanded Chen reference');
  }
  const targetHeight = reference.height * reference.scale;
  if (!Number.isFinite(targetHeight) || targetHeight < 3 || targetHeight > 15)
    throw new Error('Invalid hero display reference');
  const plans = [['talulah202', 'Idle'], ['talulahWalk202', 'Move']];
  // Prepare every result before mutating either model: partial calibration is
  // not acceptable when an animation or source asset changes.
  const results = plans.map(([key, animation]) => {
    const model = models[key], anim = model?.data?.findAnimation(animation);
    if (!model || !anim || !(model.scale > 0) || !Number.isFinite(model.bottom))
      throw new Error('Talulah calibration missing model/animation: ' + key);
    const heights = [], soles = [];
    for (const time of [0, .2, .4]) {
      const skeleton = new spine.Skeleton(model.data);
      skeleton.setToSetupPose();
      anim.apply(skeleton, 0, Math.min(time, Math.max(0, anim.duration - .001)), true, [], 1,
        spine.MixBlend.setup, spine.MixDirection.mixIn);
      skeleton.updateWorldTransform();
      let bottom = Infinity, top = -Infinity, sole = Infinity;
      for (const slot of skeleton.slots) {
        const name = slot.data.name, attachment = slot.attachment;
        if (!attachment || !/^F_/.test(name) || /weapon|light|shadow|effect|tail/i.test(name)) continue;
        let vertices;
        try {
          if (attachment.computeWorldVertices.length >= 6) {
            vertices = new Float32Array(attachment.worldVerticesLength);
            attachment.computeWorldVertices(slot, 0, attachment.worldVerticesLength, vertices, 0, 2);
          } else {
            vertices = new Float32Array(8);
            attachment.computeWorldVertices(slot.bone, vertices, 0, 2);
          }
        } catch (error) { throw new Error('Talulah attachment read failed: ' + name + ': ' + error.message); }
        for (let i = 1; i < vertices.length; i += 2) {
          const y = vertices[i];
          if (!Number.isFinite(y)) throw new Error('Non-finite Talulah vertex: ' + name);
          bottom = Math.min(bottom, y); top = Math.max(top, y);
          if (/foot|shoes/i.test(name)) sole = Math.min(sole, y);
        }
      }
      if (!Number.isFinite(sole) || !Number.isFinite(top) || !(top - bottom > 10))
        throw new Error('Talulah body or shoes could not be measured: ' + key);
      heights.push(top - bottom); soles.push(sole);
    }
    const height = heights.reduce((a, b) => a + b, 0) / heights.length;
    const newScale = targetHeight / height, bottom = soles.slice().sort((a,b)=>a-b)[1];
    if (!Number.isFinite(newScale) || newScale / model.scale < .7 || newScale / model.scale > 1.6)
      throw new Error('Talulah scale outside sanity bounds: ' + key);
    return { key, model, animation, height, bottom, newScale, originalScale: model.scale,
      originalBottom: model.bottom, heights, soles };
  });
  for (const p of results) {
    p.model.scale = p.newScale;
    p.model.bottom = p.bottom;
    p.model.height153 = { height:p.height, scale:p.newScale, bottom:p.bottom,
      centerX:p.model.centerX, expansion1517:true, talulah202:true,
      reference:'chen', method:'three native frames, body attachments and shoe soles' };
    p.model.talulahCalibration202 = { animation:p.animation, targetHeight,
      originalScale:p.originalScale, originalBottom:p.originalBottom,
      heightSamples:p.heights, soleSamples:p.soles };
  }
  return results.map(p => ({ model:p.key, animation:p.animation, targetHeight,
    rawBodyHeight:p.height, originalScale:p.originalScale, scale:p.newScale,
    scaleFactor:p.newScale/p.originalScale, originalBottom:p.originalBottom, bottom:p.bottom }));
}
if (typeof module !== 'undefined' && module.exports) module.exports = { calibrateTalulahModel202 };
