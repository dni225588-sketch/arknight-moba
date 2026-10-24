'use strict';
/* 让 WebGL 明确请求独显：powerPreference:'high-performance'。
 * 双显卡笔记本上这是浏览器挑 adapter 的唯一强信号；不写就会默认用核显。
 * 幂等：已带 powerPreference 则跳过。改完按内容哈希重命名 runtime，并同步 manifest / html。 */
const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto');
const ROOT = path.resolve(__dirname, '..');
const GAME = path.join(ROOT, 'game');
const ASSETS = path.join(GAME, 'assets');

const name = fs.readdirSync(ASSETS).find(n => /^runtime-05-.*\.js$/.test(n));
if (!name) throw new Error('runtime-05 not found');
const p = path.join(ASSETS, name);
let src = fs.readFileSync(p, 'utf8');
if (src.includes('powerPreference')) { console.log('already has powerPreference, skip'); process.exit(0); }

const from = 'new THREE.WebGLRenderer({canvas:mapCanvas,antialias:true})';
const to = 'new THREE.WebGLRenderer({canvas:mapCanvas,antialias:true,powerPreference:"high-performance",failIfMajorPerformanceCaveat:false})';
const n = src.split(from).length - 1;
if (n !== 1) throw new Error('renderer anchor count = ' + n + ' (expected 1)');
const out = src.replace(from, to);

const sha = crypto.createHash('sha256').update(out).digest('hex');
const newName = 'runtime-05-' + sha.slice(0, 20) + '.js';
const newPath = path.join(ASSETS, newName);
fs.writeFileSync(newPath, out);

const mp = path.join(GAME, 'assets-manifest.json');
const m = JSON.parse(fs.readFileSync(mp, 'utf8'));
delete m[name];
m[newName] = { mime: 'text/javascript', bytes: fs.statSync(newPath).size };
fs.writeFileSync(mp, JSON.stringify(m) + '\n');

const hp = path.join(GAME, 'moba_single.html');
let html = fs.readFileSync(hp, 'utf8');
if (!html.includes(name)) throw new Error('html does not reference ' + name);
fs.writeFileSync(hp, html.split(name).join(newName));

if (newName !== name) fs.unlinkSync(p);
console.log('patched:', name, '->', newName, '| bytes', out.length);
