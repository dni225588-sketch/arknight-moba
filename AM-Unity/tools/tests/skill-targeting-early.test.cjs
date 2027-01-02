'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {compileOperator} = require('../../game/skills/Catalog.cjs');
const {heroes} = require('../../game/lan-config.json');
const {duel, tick, near} = require('./windows-match-fixture.cjs');

const definition = id => structuredClone(require('../../game/skills/operators/' + id + '.json'));
function adjusted(id, slot, changes) {
    const def = definition(id);
    Object.assign(def.skills[slot].modules.targeting, changes);
    return compileOperator(def, heroes[id]);
}

// Apply to this match only, after learning. Other cases must see unmodified catalogue values.
function trained(id, slot, changes) {
    const trial = duel(id);
    trial.learn(slot);
    const {m} = trial;
    m.c = {...m.c, heroes: {...m.c.heroes, [id]: adjusted(id, slot, changes)}};
    return trial;
}

test('Early targeting bindings reproduce the entire shipped row including descriptions', () => {
    for (const id of ['patriot', 'texas2', 'theresis', 'jian', 'ulpian', 'wisdel', 'eyja', 'saria',
        'ascln', 'hsguma', 'typhon', 'logos', 'surtr', 'zuole', 'mlynar', 'mon3tr']) {
        const row = compileOperator(definition(id), heroes[id]);
        assert.deepEqual(row, heroes[id], id);
        // The training bridge also compares the serialized catalogue revision.
        assert.equal(JSON.stringify(row), JSON.stringify(heroes[id]), id);
    }
});

test('Collision radius and displayed width share the effective dimension for each line rule', () => {
    for (const [id, slot, field, width, radius] of [
        ['saria', 0, 'radius', 7, 3.5], ['saria', 2, 'radius', 7, 3.5],
        ['patriot', 1, 'width', 3.5, 1.75], ['mon3tr', 1, 'width', 3.5, 1.75],
        // Both Mlynar dashes compare centre distance directly to width.
        ['mlynar', 0, 'width', 3.5, 3.5], ['mlynar', 1, 'width', 3.5, 3.5],
    ]) {
        const s = adjusted(id, slot, {[field]: 3.5}).skills[slot];
        assert.deepEqual([s.width, s.radius], [width, radius], id + slot);
    }
});

test('Surtr E uses the same dimensions for the tip, compatibility rows and molten hit test', () => {
    for (const changes of [{}, {castRange: 14}, {width: 8}, {castRange: 14, width: 8}]) {
        const {m, v, cast} = trained('surtr', 1, changes);
        const hero = m.c.heroes.surtr;
        const {range, width, desc} = hero.skills[1];
        for (const e of [hero.mechanics170.e, hero.molten171.e]) {
            assert.deepEqual([e.range, e.width], [range, width]);
        }
        assert.ok(desc.includes('长' + range + '单位、宽' + width + '单位'));
        Object.assign(v, {x: 12, z: 3});
        const hp = v.hp;
        cast(1, 14, 0);
        assert.equal(v.hp < hp, changes.castRange === 14 && changes.width === 8);
    }
    assert.equal(adjusted('surtr', 0, {angleDegrees: 45}).mechanics170.q.angle, 45);
    assert.equal(adjusted('surtr', 2, {attackRange: 19}).mechanics170.r.range, 19);
});

test('Logos Q range and R cone affect the first damage tick after a live change', () => {
    for (const [slot, changes] of [[0, {auraRadius: 1}], [2, {angleDegrees: 30}]]) {
        for (const narrowed of [false, true]) {
            const {v, cast} = trained('logos', slot, narrowed ? changes : {});
            Object.assign(v, {x: 2, z: 3});
            const hp = v.hp;
            cast(slot, 10, 0);
            tick(12);
            assert.equal(v.hp < hp, !narrowed, 'slot ' + slot);
        }
    }
});

test('Mon3tr healing and deployment read the live medical ranges', () => {
    const q = adjusted('mon3tr', 0, {castRange: 8});
    assert.equal(q.mechanics170.qRange, 8);
    assert.ok(q.skills[0].desc.includes('在8单位内选取'));
    const {m, cast} = trained('mon3tr', 1, {castRange: 3});
    cast(1, 9, 0);
    near(m.events.find(e => e.action === 'deploy').x, 3, 'deployment clamp');
});

test('Patriot dash uses the edited width for collisions and ends at the tuned range', () => {
    for (const width of [4, 6]) {
        const {p, v, cast} = trained('patriot', 1, {castRange: 8, width});
        Object.assign(v, {x: 5, z: 2.8});
        const hp = v.hp;
        cast(1, 12, 0);
        tick(10);
        near(p.x, 8, 'rush');
        assert.equal(v.hp < hp, width === 6);
    }
});

test('Patriot spear range interpolates between the same endpoints as the description', () => {
    const {m, p, cast, learn} = duel('patriot');
    learn(2);
    p.north.destroy = true;
    const patriot = definition('patriot');
    Object.assign(patriot.skills[2].modules.special.spear, {minRange: 15, maxRange: 41, width: 4.6});
    const row = compileOperator(patriot, heroes.patriot);
    assert.ok(row.skills[2].desc.includes('宽4.6单位，射程15单位至41单位'));
    m.c = {...m.c, heroes: {...m.c.heroes, patriot: row}};
    cast(2, 12, 0);
    tick(20);
    cast(2, 12, 0);
    const release = m.events.find(e => e.phase === 'throw');
    near(release.n, .5, 'power');
    near(release.radius, 28, 'reach');
});

test('Distance text follows world coordinates and linked talent text', () => {
    assert.ok(adjusted('jian', 0, {rangeBonus: 8}).skills[0].desc.includes('普通攻击射程增加8单位'));
    assert.ok(adjusted('wisdel', 2, {radius: 11}).talents[1].desc.includes('R期间仍使用半径11单位的爆炸范围'));
    assert.ok(adjusted('typhon', 2, {radius: 4.5}).skills[2].desc.includes('落点半径4.5单位内'));
});
