'use strict';
const assert = require('node:assert/strict');

// PERF-219-02. Scope the anchors to EW. Other operators have their own
// independent copies of the same ordinary mesh factory.
const marker = '/* PERF-219 EW attachment rollback */';
const sections = [
  ['function createEwScene195(', 'function createEwWorld195(', [
    // A renderer can fail in make/bind or in the node lookup before the
    // normal rows list has taken ownership of its material.
    ['g.root.add(holder.branch);', marker + 'let pendingMesh219;try{g.root.add(holder.branch);'],
    ['const row=materials.make(mesh,r.material,', 'pendingMesh219=mesh;const row=materials.make(mesh,r.material,'],
    ['if(!row)continue;holder.nodes.get(r.node).add(mesh);', 'if(!row){pendingMesh219=null;continue;}holder.nodes.get(r.node).add(mesh);'],
    ['holder.rows.push({mesh,source:r,...row});', 'holder.rows.push({mesh,source:r,...row});pendingMesh219=null;'],
    ['holders.add(holder);animate(holder,0);return holder;',
     'holders.add(holder);animate(holder,0);return holder;}catch(error){if(pendingMesh219){materials.release(pendingMesh219);pendingMesh219.removeFromParent();}holders.add(holder);release(holder);throw error;}']
  ]],
  ['function createEwNative195(', 'function createEwRibbons195(', [
    // Commit the root and simulation group only once attach and placement
    // succeed. From this point the existing play catch owns a complete p.
    ["root.name='EW original195 / '+effect;fxArena.add(root);const g=",
     "root.name='EW original195 / '+effect;const g="],
    ['NATIVE10.groups.push(g);const h=ordinary.attach(', 'let h,nativeRoot;try{h=ordinary.attach('],
    ['new Set([h]);const nativeRoot=src.nodes.find(', 'new Set([h]);nativeRoot=src.nodes.find('],
    ['h.nodes.get(nativeRoot.id).position.set(0,0,0);const p=',
     'h.nodes.get(nativeRoot.id).position.set(0,0,0);}catch(error){if(h)ordinary.release(h);throw error;}const p='],
    ['try{for(const original of db.particleEffects[effect]||[]){',
     'try{fxArena.add(root);NATIVE10.groups.push(g);for(const original of db.particleEffects[effect]||[]){']
  ]]
];

function edit(text, undo) {
  for (const [start, end, rules] of sections) {
    const i = text.indexOf(start), j = text.indexOf(end, i + start.length);
    assert(i >= 0 && j > i && text.lastIndexOf(start) === i, 'EW factory changed: ' + start);
    let body = text.slice(i,j);
    for (const rule of undo ? rules.slice().reverse() : rules) {
      const [from,to] = undo ? [rule[1],rule[0]] : rule;
      const at = body.indexOf(from);
      assert(at >= 0 && at === body.lastIndexOf(from), 'EW guard anchor changed: ' + from);
      body = body.slice(0,at) + to + body.slice(at + from.length);
    }
    text = text.slice(0,i) + body + text.slice(j);
  }
  return text;
}
function strip(text) { return text.includes(marker) ? edit(text,true) : text; }
function apply(text) { return edit(strip(text),false); }
module.exports = {apply,strip};

