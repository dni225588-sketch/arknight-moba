'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {fileHash} = require('./workflow.cjs');
const root = path.resolve(__dirname, '..');
const output = path.join(root, 'reports/fx-pos-002');
const base = require('../docs/releases/HEX-009-b2-source.json');
const candidate = require('../docs/releases/FX-POS-002-b2-source.json');
const difficulty = [
  ['硬件 · 前摇中开 Q', 'talulah-b2-gpu'],
  ['硬件 · 先开 Q', 'talulah-b2-primed'],
  ['软件 · 先开 Q', 'talulah-b2-software'],
  ['软件 · 前摇中开 Q', 'talulah-b2-software-late'],
  ['模拟手机 · 前摇中开 Q', 'talulah-b2-touch'],
  ['模拟手机 · 先开 Q', 'talulah-b2-touch-primed']
];
const values = samples => samples.filter(s => s.particles > 0 && s.age >= 0 && s.age < .14);

function readRun(folder, receipt) {
  const file = path.join(folder, 'report.json');
  const report = JSON.parse(fs.readFileSync(file, 'utf8'));
  assert.equal(report.testedRuntimeSHA256, receipt.runtimeSHA256);
  if (receipt === candidate) assert(report.passed && report.correctInputOrder);
  return {
    renderer: report.renderer[0],
    device: report.device || 'pc',
    viewport: report.screen,
    file: path.relative(root, file).replaceAll('\\', '/'),
    sha256: fileHash(file),
    attacks: report.attacks.map(attack => {
      const measured = values(attack.samples);
      assert(measured.length);
      const screenshot = path.join(folder, attack.label + '.png');
      assert.equal(fileHash(screenshot), attack.screenshot);
      if (receipt === candidate) {
        const expected = attack.label.startsWith('q') ? ['qSwing', 'qImpact'] : ['basicSwing', 'basicHit'];
        assert.deepEqual(attack.soundSourceStarts.toSorted(), expected.toSorted());
      }
      return {
        label: attack.label,
        frames: measured.length,
        clips: [...new Set(measured.map(s => s.clip))],
        maxErrorPx: Math.max(...measured.map(s => s.distPx)),
        charges: [attack.chargesBefore, attack.chargesAfter],
        maxImpactErrorXZ: Math.max(...attack.impact.map(v => v.worldError)),
        audioStarts: attack.soundSourceStarts,
        frame: attack.samples.find(s => s.particles > 0 && s.age >= .055),
        screenshot: path.relative(root, screenshot).replaceAll('\\', '/'),
        sha256: attack.screenshot
      };
    })
  };
}

const before = readRun(path.join(root,'reports/fx-pos-001/talulah-gpu'), base);
const runs = difficulty.map(([title, folder]) => ({title, ...readRun(path.join(output, folder), candidate)}));
const id = name => name === 'q1' ? '第一刀' : '第二刀';
const pretty = value => value < .001 ? '小于 0.001' : value.toFixed(1);
function figure(title, attack) {
  const {bladePx:[x,y],fxPx:[a,b]} = attack.frame;
  const image = path.relative(output, path.join(root, attack.screenshot)).replaceAll('\\','/');
  return `<figure><svg viewBox="485 185 460 330" role="img" aria-label="${title}"><image href="${image}" width="1440" height="810"/>
    <path d="M${x} ${y} L${a} ${b}" stroke="#fff" stroke-dasharray="3 2"/>
    <circle cx="${x}" cy="${y}" r="6" fill="none" stroke="#41ffcc" stroke-width="2"/>
    <path d="M${a-4} ${b} h8 M${a} ${b-4} v8" stroke="#ff6992" stroke-width="2.5"/></svg>
    <figcaption>${title} · 当前帧相距 ${pretty(attack.frame.distPx)} px</figcaption></figure>`;
}

const oldAttack = before.attacks.find(a => a.label === 'q1');
const newAttack = runs[0].attacks.find(a => a.label === 'q1');
const rows = runs.flatMap(run => run.attacks.filter(a => a.label.startsWith('q')).map(a =>
  `<tr><td>${run.title}</td><td>${id(a.label)}</td><td>${a.clips.join(' / ')}</td><td>${a.frames}</td><td>${pretty(a.maxErrorPx)} px</td><td>${a.charges.join(' → ')}</td></tr>`
));
const html = `<!doctype html><html lang="zh"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
  <title>塔露拉挥剑 · 修复前后</title><style>body{font:16px/1.6 system-ui;background:#182126;color:#ecf2ed;max-width:1000px;margin:3em auto;padding:0 1em}h1{line-height:1.2}figure{margin:0}svg{width:100%;background:#101619}.comparison{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:1em}table{border-collapse:collapse;margin-top:1.5em}td,th{text-align:left;padding:.4em .7em;border-bottom:1px solid #455251}.table{overflow:auto}</style>
  <h1>塔露拉挥剑 · 修复前后</h1><p>普通攻击前摇中按 Q，观察首刀。绿圈标出当前画面的剑骨中点，粉色十字标出刀光的发射位置。两组原始截图均为 1440 × 810。</p>
  <div class="comparison">${figure('修复前', oldAttack)}${figure('修复后', newAttack)}</div>
  <div class="table"><table><thead><tr><th>实际输入与环境</th><th>强化攻击</th><th>角色动作</th><th>初段可见帧数</th><th>最大位置差</th><th>强化次数</th></tr></thead><tbody>${rows.join('')}</tbody></table></div>
  <p>仅统计出手后 140 ms 内可见刀光。软件渲染使用 SwiftShader，硬件渲染使用笔记本 RTX 4070。模拟手机使用触屏横屏布局（915 × 412，DPR 2）。两次强化的独立命中位置均与当帧受击目标重合。</p></html>`;
fs.writeFileSync(path.join(output,'talulah-compare.html'),html);
fs.writeFileSync(path.join(output,'talulah-anchors.json'),JSON.stringify({
  passed:true, runtimeSHA256:candidate.runtimeSHA256, baseSHA256:base.runtimeSHA256, before, runs
},null,2)+'\n');
