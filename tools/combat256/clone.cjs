'use strict';
// COMBAT256-01. Correct the original shade atlas only, at texture upload.
const assert = require('node:assert/strict');

function cleanShadePMA256(image) {
  // trap_761_skzthx is already premultiplied but compressed texels outside
  // the silhouette contain RGB even at alpha 0. ONE blending adds this RGB.
  const canvas = document.createElement('canvas');
  canvas.width = image.naturalWidth || image.width;
  canvas.height = image.naturalHeight || image.height;
  const ctx = canvas.getContext('2d', {willReadFrequently: true});
  ctx.drawImage(image, 0, 0);
  const page = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const pixels = page.data;
  for (let i = 0; i < pixels.length; i += 4) {
    const a = pixels[i + 3];
    if (a === 255) continue;
    pixels[i] = Math.min(pixels[i], a);
    pixels[i + 1] = Math.min(pixels[i + 1], a);
    pixels[i + 2] = Math.min(pixels[i + 2], a);
  }
  // ImageData is retained by Spine for WebGL context restoration.
  return page;
}

exports.patch = function patch(ctx) {
  const load = 'async function loadTheresisShade(){';
  const upload = 'return new spine.webgl.GLTexture(gl,image);});const data=new spine.SkeletonBinary';
  for (const marker of [load, upload]) {
    assert.equal(ctx.rt.split(marker).length, 2, 'Missing or ambiguous anchor: '+marker);
  }
  assert(!ctx.rt.includes('cleanShadePMA256'), 'Shade already patched');
  ctx.rt = ctx.rt.replace(load, () => cleanShadePMA256.toString()+'\n'+load)
    .replace(upload, upload.replace('gl,image', 'gl,cfg===MODELS.theresisShade?cleanShadePMA256(image):image'));
};
