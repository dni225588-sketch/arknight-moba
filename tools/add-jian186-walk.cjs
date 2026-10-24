'use strict';
/* Register the already exported ORIGINAL build/walk skeleton, not a fake Move
 * alias. No writes on import/prepare; root explicitly runs this before the four
 * existing integration commands. Existing battle/portrait metadata is retained. */
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const U = require('./jian186-patch-utils.cjs');
const ROOT = path.resolve(__dirname, '..');
function inspectWalk(root, source) {
  const files = Object.fromEntries(['skel', 'atlas', 'png'].map(ext => [ext, fs.readFileSync(path.join(source, 'build_char_4116_blkkgt.' + ext))]));
  const image = files.png;
  if (!image.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]))) throw Error('original jian walk PNG invalid');
  const width = image.readUInt32BE(16), height = image.readUInt32BE(20);
  const html = fs.readFileSync(path.join(root, 'game', 'moba_single.html'), 'utf8');
  let library;
  for (const match of html.matchAll(/\bsrc=["'](assets\/[a-f\d]{64}\.js)["']/g)) {
    const text = fs.readFileSync(path.join(root, 'game', match[1]), 'utf8');
    if (text.includes('SkeletonBinary.prototype.readSkeletonData') && !text.includes('var GLTexture =')) { library = text; break; }
  }
  if (!library) throw Error('production Spine CPU parser dependency not found');
  const context = { console };
  vm.runInNewContext(library, context, { filename: 'production-spine-core.js' });
  const spine = context.spine;
  // Parsing only: no WebGL/browser/upload claim. The headless probe checks the
  // actual game loader, decoded PNG and live GL texture after integration.
  const atlas = new spine.TextureAtlas(files.atlas.toString('utf8'), () => ({ setFilters() {}, setWraps() {}, getImage: () => ({ width, height }) }));
  const data = new spine.SkeletonBinary(new spine.AtlasAttachmentLoader(atlas)).readSkeletonData(new Uint8Array(files.skel));
  for (const name of ['Move', 'Relax']) if (!(data.findAnimation(name)?.duration > 0)) throw Error('original build animation missing: ' + name);
  const inspected = { source: 'original build_char_4116_blkkgt', width, height, bones: data.bones.length, slots: data.slots.length,
    animations: data.animations.map(a => ({ name: a.name, duration: a.duration })), syntheticAnimation: false };
  return { files, inspected };
}
function prepare(root = ROOT) {
  const source = path.join(root, '.local', 'ark', 'char_4116_blkkgt');
  const { files, inspected } = inspectWalk(root, source);
  const mp = path.join(root, 'game', 'assets-manifest.json'), metaPath = path.join(root, 'heroes', 'jian186-assets.json');
  const manifest = JSON.parse(fs.readFileSync(mp, 'utf8')), meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
  const changes = [], walk = {};
  for (const [ext, bytes] of Object.entries(files)) {
    const file = U.sha256(bytes) + '.' + ext;
    changes.push([path.join(root, 'game', 'assets', file), bytes]);
    manifest[file] = { ...(manifest[file] || {}), mime: ext === 'png' ? 'image/png' : ext === 'atlas' ? 'text/plain' : 'application/octet-stream', bytes: bytes.length };
    walk[ext] = { file, bytes: bytes.length, source: 'build_char_4116_blkkgt.' + ext };
  }
  meta.walk = walk; meta.walkValidation = inspected;
  changes.push([mp, JSON.stringify(manifest) + '\n'], [metaPath, JSON.stringify(meta, null, 2)]);
  return { changes, inspected };
}
if (require.main === module) {
  const plan = prepare(), changed = U.commitFiles(plan.changes);
  console.log('Original jian walk:', JSON.stringify(plan.inspected), '| changed files', changed);
}
module.exports = { prepare, inspectWalk };
