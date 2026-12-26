'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const old = require('../art-source/hex007/live-cards.json').cards;
const {operatorCards} = require('../art-source/hex008/cards.cjs');
const {BEGIN,END} = require('../art-source/hex007/client.cjs');
const snapshot = 'ceb3102b07af25255110af6257f4fc4c22a35ca50e507d418c152048decddf97';
const sha = value => crypto.createHash('sha256').update(value).digest('hex');
const copy = cards => cards.map(({id,description,rules})=>({id,description,rules}));
const withoutCopy = ({description,rules,...rest}) => rest;

const oldBytes = JSON.stringify(old);
const updated = operatorCards(old);
assert.equal(JSON.stringify(old),oldBytes,'Must preserve previous card catalog');
assert.deepEqual(updated.map(withoutCopy),old.map(withoutCopy));
assert.deepEqual(operatorCards(updated),updated,'Must be safe to reapply');
assert.throws(()=>operatorCards([...old.slice(1),old[1]]),/duplicate/);
assert.throws(()=>operatorCards([{...old[0],description:'Unreviewed change'},...old.slice(1)]),/Unreviewed/);
assert.equal(sha(JSON.stringify(copy(updated))),snapshot);

const byId = Object.fromEntries(updated.map(c=>[c.id,c]));
const projectile = updated.filter(c=>c.category==='projectile');
assert.equal(projectile.length,14);
for(const c of projectile) {
  assert.match(c.description,/敌方干员/,c.id);
  assert(c.rules.some(r=>r.includes('原普攻')&&r.includes('不计海克斯命中次数')),c.id);
}
for(const id of ['S01','S03','S05','UC02','UC03','UC08','UC12']) assert.match(byId[id].description,/干员/);
assert.match(byId.C04.rules.join(' '),/护盾只给持有者/);
assert.match(byId.A01.description,/补刀6个小兵或野怪/);
assert.match(byId.A05.description,/补刀4个小兵或野怪/);
assert.doesNotMatch(byId.A05.rules.join(' '),/延寿|提高小节生命/);
assert.match(byId.UC04.rules.join(' '),/小兵、野怪或敌方普通召唤物均计数/);
assert.match(byId.UC07.rules.join(' '),/兵线、野怪和正常击败经验/);
const report={cardCount:updated.length,projectileCount:projectile.length,changedDescriptionsOrRules:old.filter((c,i)=>JSON.stringify(c)!==JSON.stringify(updated[i])).length,copySHA256:snapshot};

// A normal client uses one installed spec for the offers, selection and collection.
// Supplying a candidate additionally verifies those packed card bytes and its original icons.
if(process.argv[2]) {
  const root=path.resolve(__dirname,'..');
  const previous=require('../docs/releases/MAP-ART-001-b4-source.json');
  function packed(game) {
    const read=file=>fs.readFileSync(path.join(game,file),'utf8');
    const runtime=read('moba_single.html').match(/data-runtime-05="(assets\/[^"]+)"/)[1];
    const rt=read(runtime),start=rt.indexOf(BEGIN),end=rt.indexOf(END,start);
    assert(start>=0&&end>start&&rt.indexOf(BEGIN,start+BEGIN.length)<0);
    const block=rt.slice(start,end),open=block.lastIndexOf('})({'),close=block.lastIndexOf(');');
    assert(open>0&&close>open);
    return {spec:JSON.parse(block.slice(open+3,close)),runtimeSHA256:sha(rt)};
  }
  const prior=packed(path.resolve(root,previous.game));
  const actual=packed(path.resolve(process.argv[2]));
  assert.deepEqual(actual.spec.cards,operatorCards(prior.spec.cards),'Packed cards must include the contracted effects and original icons');
  assert.deepEqual(actual.spec.tiers,prior.spec.tiers);
  assert.equal(actual.spec.css,prior.spec.css);
  report.packedCards=actual.spec.cards.length;
  report.iconsVerified=prior.spec.cards.length;
  report.runtimeSHA256=actual.runtimeSHA256;
}
console.log(JSON.stringify(report,null,2));
