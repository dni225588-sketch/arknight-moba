'use strict';
/* 把锏的 spine（skel/atlas/png）按仓库约定放进 game/assets（内容哈希命名）并登记清单。
 * 只做资源落地，不改 runtime；客户端注册表另一步。 */
const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto');
const ROOT = path.resolve(__dirname, '..');
const SRC = path.join(ROOT, '.local', 'ark', 'char_4116_blkkgt');
const ASSETS = path.join(ROOT, 'game', 'assets');
const MANIFEST = path.join(ROOT, 'game', 'assets-manifest.json');

const FILES = [
  ['char_4116_blkkgt.skel', 'skel'],
  ['char_4116_blkkgt.atlas', 'atlas'],
  ['char_4116_blkkgt.png', 'png']
];

const manifest = JSON.parse(fs.readFileSync(MANIFEST, 'utf8'));
const TEMPLATE = Object.values(manifest).find(v => v && typeof v === 'object') || {};
console.log('manifest entry template:', JSON.stringify(TEMPLATE));
const out = {};
for (const [name, ext] of FILES) {
  const src = path.join(SRC, name);
  if (!fs.existsSync(src)) throw new Error('missing source: ' + src);
  const buf = fs.readFileSync(src);
  const hash = crypto.createHash('sha256').update(buf).digest('hex');
  const destName = hash + '.' + ext;
  const dest = path.join(ASSETS, destName);
  if (!fs.existsSync(dest)) fs.writeFileSync(dest, buf);
  manifest[destName] = Object.assign({}, TEMPLATE, { bytes: buf.length });
  out[ext] = { file: destName, bytes: buf.length, source: name };
  console.log('asset', ext.padEnd(5), destName, buf.length, 'B  <-', name);
}
fs.writeFileSync(MANIFEST, JSON.stringify(manifest) + '\n');
console.log('manifest entries:', Object.keys(manifest).length);
fs.writeFileSync(path.join(ROOT, 'heroes', 'jian186-assets.json'), JSON.stringify(out, null, 2));
