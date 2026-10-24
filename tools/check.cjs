'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { rootFiles, isForbidden, inspectGame } = require('./repository.cjs');

const root = path.resolve(__dirname, '..');
// Diagnostics and package output are ignored by Git and are never source input.
// Keep checking all authored code/assets while allowing local report attachments.
const ignoredDirs = new Set(['.git', '.local', 'node_modules', 'dist', 'coverage', 'reports', 'build', '__pycache__']);
const textExtensions = new Set(['.cjs', '.js', '.json', '.html', '.md', '.txt', '.svg', '.atlas']);
const credentialPatterns = [
  /-----BEGIN (?:[A-Z]+ )?PRIVATE KEY-----/,
  /gh[pousr]_[A-Za-z0-9]{30,}/,
  /github_pat_[A-Za-z0-9_]{30,}/,
  /\bAKIA[0-9A-Z]{16}\b/,
  /\bsk-(?:proj-)?[A-Za-z0-9_-]{40,}/
];
function filesIn(folder) {
  return fs.readdirSync(folder, { withFileTypes: true }).flatMap(entry => {
    if (entry.isSymbolicLink()) throw Error('Unreviewed symbolic link: ' + path.relative(root, path.join(folder, entry.name)));
    if (entry.isDirectory()) return ignoredDirs.has(entry.name) ? [] : filesIn(path.join(folder, entry.name));
    return entry.isFile() ? [path.join(folder, entry.name)] : [];
  });
}
function check() {
  const game = path.join(root, 'game');
  const { manifest } = inspectGame(game);
  for (const entry of fs.readdirSync(game, { withFileTypes: true })) {
    if (entry.name === 'assets' && entry.isDirectory()) continue;
    if (!rootFiles.includes(entry.name) || !entry.isFile()) throw Error('Unreviewed game entry: ' + entry.name);
  }
  for (const entry of fs.readdirSync(path.join(game, 'assets'), { withFileTypes: true })) {
    if (!entry.isFile() || !Object.hasOwn(manifest, entry.name)) throw Error('Resource is absent from manifest: assets/' + entry.name);
  }
  const files = filesIn(root);
  let bytes = 0;
  for (const file of files) {
    const relative = path.relative(root, file);
    const size = fs.statSync(file).size;
    bytes += size;
    if (isForbidden(relative)) throw Error('Forbidden repository path: ' + relative);
    if (size > 100 * 1024 * 1024) throw Error('File exceeds 100 MiB: ' + relative);
    if (textExtensions.has(path.extname(file).toLowerCase())) {
      const content = fs.readFileSync(file, 'utf8');
      if (credentialPatterns.some(pattern => pattern.test(content))) throw Error('Possible embedded credential in: ' + relative);
    }
  }
  for (const name of ['moba_single.html', 'PRTS地图编辑器.html']) {
    const content = fs.readFileSync(path.join(game, name), 'utf8');
    for (const match of content.matchAll(/\bassets\/([A-Za-z0-9][A-Za-z0-9._-]*\.[A-Za-z0-9]{2,6})\b/g)) {
      if (!Object.hasOwn(manifest, match[1])) throw Error('Unlisted resource reference in ' + name + ': assets/' + match[1]);
    }
  }
  const syntaxFiles = files.filter(file => file.endsWith('.cjs') || file === path.join(game, 'editor-map.js'));
  for (const file of syntaxFiles) {
    const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8', windowsHide: true });
    if (result.error) throw result.error;
    if (result.status !== 0) throw Error('JavaScript syntax check failed: ' + path.relative(root, file));
  }
  console.log('Checked ' + files.length + ' files, ' + Object.keys(manifest).length + ' assets, ' + (bytes / 1024 / 1024).toFixed(1) + ' MiB.');
  console.log('Manifest, file sizes, server/tool syntax, and common credential patterns passed.');
}
if (require.main === module) {
  try { check(); } catch (error) { console.error(error.message); process.exitCode = 1; }
}
module.exports = { check };
