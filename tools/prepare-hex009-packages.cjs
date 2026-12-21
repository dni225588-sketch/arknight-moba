'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const W = require('./workflow.cjs');
const gate = require('./preview-package207-check.cjs');
const pc206 = require('../art-source/package206/pc-identity.cjs');
const android205 = require('../art-source/release205/native-identity.cjs');
const android206 = require('../art-source/package206/android-identity.cjs');
const root = path.resolve(__dirname, '..');
const baseFile = 'art-source/release204/native-base203.json';
const stage = path.join(root, '.local/package207/native');
const read = file => JSON.parse(fs.readFileSync(path.resolve(root,file), 'utf8').replace(/^\uFEFF/,''));
function write(file, data) {
  fs.mkdirSync(path.dirname(file), {recursive:true});
  if (fs.existsSync(file)) assert(fs.readFileSync(file).equals(Buffer.from(data)), 'Existing staging file differs: '+file);
  else fs.writeFileSync(file, data, {flag:'wx'});
}
const json = value => Buffer.from(JSON.stringify(value,null,2)+'\n');
function android(name, bytes) {
  const prior = android205.patchFile('android/'+name, bytes);
  const text206 = android206.patchFile(name, prior);
  assert(android206.stripFile(name,text206).equals(prior), name);
  assert(android205.stripFile('android/'+name,prior).equals(bytes),name);
  if (!/\.(?:ps1|xml|py|java|cjs|md|txt|html)$/i.test(name)) return text206;
  return Buffer.from(text206.toString('utf8').replaceAll('2.0.6','2.0.7')
    .replaceAll('2000600','2000700').replaceAll('preview-package206-check.cjs','preview-package207-check.cjs'));
}

function prepare() {
  const ctx = gate.frozenContext(), checked = {...ctx.entry,testedSourceFingerprint:ctx.fp};
  const {meta,inventory} = ctx;
  const base = read(baseFile);
  const binding = json({schema:1, preview:true, formalRelease:false, version:meta.version,
    build:meta.build, runtime:meta.runtime, bootstrap:meta.bootstrap, source:checked.source,
    sourceSHA256:checked.sourceSHA256, inventory:checked.inventory, inventorySHA256:checked.inventorySHA256,
    fingerprint:checked.testedSourceFingerprint, files:inventory.files});
  const bindingSHA = W.sha(binding);
  write(path.join(stage,'pc/preview-game-binding.json'),binding);
  const files = {pc:{},android:{}};
  for (const [src, row] of Object.entries(base.files)) {
    const match = /^native\/(pc|android)\/(.+)$/.exec(src);
    if (!match) continue;
    const [, platform, name] = match;
    const bytes = fs.readFileSync(path.join(root,src));
    assert.equal(bytes.length, row.bytes);
    assert.equal(W.sha(bytes), row.sha256, src);
    let result;
    if (platform === 'android') result = android(name,bytes);
    else {
      const previous = pc206.patchFile(name,bytes,bindingSHA);
      assert(pc206.stripFile(name,previous,bytes,bindingSHA).equals(bytes), src);
      if (['Launcher.cs','game-inventory.cjs','guide.txt','build.ps1'].includes(name)) {
        let value = previous.toString('utf8').replaceAll('2.0.6',meta.version)
          .replaceAll('ark-moba-hex206-preview',meta.build)
          .replaceAll('海克斯206-preview-client','海克斯207-preview-client')
          .replaceAll('protocol build hex206-preview','protocol build hex207-preview');
        if (name==='game-inventory.cjs') {
          assert(/^[a-z0-9-]+\.js$/i.test(meta.bootstrap), 'Invalid loader name');
          value = value.replace('hex207-bootstrap-dev\\.js',meta.bootstrap.replace('.', '\\.'));
        }
        if (name==='guide.txt') value = '灰烬交汇 '+meta.version+' · 海克斯预览客户端\r\n\r\n解压整个 ZIP，运行同目录的 EXE。从编成页进入海克斯模式。\r\n本次新增藏品型海克斯「Scout的狙击镜」与「Blaze的电锯」。完整更新内容见随包说明。\r\n';
        result = Buffer.from(value);
      } else result = previous;
    }
    write(path.join(stage,platform,name),result);
    files[platform][name] = {bytes:result.length,sha256:W.sha(result),sourceSHA256:row.sha256};
  }
  const icon = 'app/src/main/res/mipmap/ic_launcher_preview.xml';
  write(path.join(stage,'android',icon),android206.ICON);
  files.android[icon] = {bytes:Buffer.byteLength(android206.ICON),sha256:W.sha(android206.ICON)};
  const pcInventory = require(path.join(stage,'pc/game-inventory.cjs')).inspect(path.join(root,meta.game));
  assert.equal(pcInventory.build,meta.build);
  assert.equal(pcInventory.runtime,meta.runtime);
  for (const platform of ['pc','android']) {
    write(path.join(stage,platform,'preparation.json'),json({
      schema:1,passed:true,version:meta.version,platform,preview:true,runtimeSHA256:meta.runtimeSHA256,fingerprint:checked.testedSourceFingerprint,
      bindingSHA256:bindingSHA,sourceSHA256:checked.sourceSHA256,files:files[platform]}));
  }
  return {game:path.join(root,meta.game),stage,pcFiles:Object.keys(files.pc).length,androidFiles:Object.keys(files.android).length};
}
module.exports = {prepare};
if (require.main === module) console.log(JSON.stringify(prepare()));
