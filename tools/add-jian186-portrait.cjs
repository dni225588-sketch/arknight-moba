'use strict';
/* 把锏的立绘（E0）作为选人卡头像加入 assets 与清单。 */
const fs = require('node:fs'), crypto = require('node:crypto'), path = require('node:path');
const ROOT = path.resolve(__dirname, '..');
const src = path.join(ROOT, '.local', 'ark', 'char_4116_blkkgt', 'char_4116_blkkgt_1.png');
const buf = fs.readFileSync(src);
const name = crypto.createHash('sha256').update(buf).digest('hex') + '.png';
const dst = path.join(ROOT, 'game', 'assets', name);
if (!fs.existsSync(dst)) fs.writeFileSync(dst, buf);
const mp = path.join(ROOT, 'game', 'assets-manifest.json');
const m = JSON.parse(fs.readFileSync(mp, 'utf8'));
m[name] = { mime: 'image/png', bytes: buf.length };
fs.writeFileSync(mp, JSON.stringify(m) + '\n');
const metaPath = path.join(ROOT, 'heroes', 'jian186-assets.json');
const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
meta.portrait = { file: name, bytes: buf.length, source: 'char_4116_blkkgt_1.png' };
fs.writeFileSync(metaPath, JSON.stringify(meta, null, 2));
console.log('portrait', name, buf.length, 'B | manifest', Object.keys(m).length);
