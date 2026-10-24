'use strict';
/* 修正 HTML 实际引用的 runtime 清单字节数，保留独立修复命令。 */
const fs = require('node:fs'), path = require('node:path');
const { linkedRuntime, commitFiles } = require('./jian186-patch-utils.cjs');
function main(root = path.resolve(__dirname, '..')) {
  const mp = path.join(root, 'game', 'assets-manifest.json');
  const manifest = JSON.parse(fs.readFileSync(mp, 'utf8'));
  const name = linkedRuntime(fs.readFileSync(path.join(root, 'game', 'moba_single.html'), 'utf8'));
  if (!manifest[name]) throw Error('linked runtime missing from manifest: ' + name);
  const size = fs.statSync(path.join(root, 'game', 'assets', name)).size;
  if (manifest[name].bytes === size) return console.log('bytes ok', name, size);
  manifest[name].bytes = size;
  commitFiles([[mp, JSON.stringify(manifest) + '\n']]);
  console.log('bytes fixed', name, size);
}
if (require.main === module) main();
module.exports = { main };
