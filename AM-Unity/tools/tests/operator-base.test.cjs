'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { config, game, battle, normal, near } = require('./windows-match-fixture.cjs');
const { compileOperator, baseLimits } = require('../../game/skills/Catalog.cjs');
const { Balance149k } = game.module.exports;
const definition = id => structuredClone(require('../../game/skills/operators/' + id + '.json'));
const plain = value => JSON.parse(JSON.stringify(value));

test('All operators own the complete base schema and share one bound table with the LAN and Unity engines', () => {
    assert.deepEqual(plain(Balance149k.FIELDS), baseLimits);
    const expected = ['level', 'hp', 'hpPer', 'mp', 'mpPer', 'mpRegen', 'ad', 'adPer', 'ap',
        'as', 'asPer', 'armor', 'armorPer', 'mr', 'mrPer', 'speed', 'haste', 'range'].sort();
    for (const [id, hero] of Object.entries(config.heroes)) {
        const def = definition(id);
        assert.deepEqual(Object.keys(def.base).sort(), expected, id);
        assert.deepEqual(hero.base, def.base, id);
        assert.equal(hero.range, def.base.range);
        assert.equal(hero.resourceKind, def.resourceKind);
        assert.deepEqual(compileOperator(def, { ...hero, base: { hp: -1 }, range: -1 }), hero, id);
        const { level, ...defaults } = def.base;
        assert.deepEqual(plain(Balance149k.defaults(config.heroes, id)), defaults);
        assert.deepEqual(plain(Balance149k.normalize({ version: 1, heroes: { [id]: { base: defaults } } },
            config.heroes)).heroes, {});
        assert.equal(level, id === 'zuole' ? 18 : 1);
    }
});

test('Validation rejects missing, impossible and duplicate sources without modifying the input', () => {
    const check = (id, change) => {
        const def = definition(id);
        change(def);
        const before = structuredClone(def);
        assert.throws(() => compileOperator(def, config.heroes[id]));
        assert.deepEqual(def, before);
    };
    check('chen', d => delete d.base.speed);
    check('chen', d => { d.base.hp = 0; });
    check('chen', d => { d.base.as = 0; });
    check('chen', d => { d.base.range = Infinity; });
    check('chen', d => { d.base.adPer = '3'; });
    check('chen', d => { d.base.mana = 150; });
    check('chen', d => { d.shared.range = 8; });
    check('viviana', d => { d.shared.modeOverrides.unity.base.ad = -2; });
    check('ray', d => { d.base.mp = 100; });
    check('duke234', d => { d.base.mpRegen = 5; });
    check('kaltsit', d => { d.shared.mechanics201.doctor.range = 17; });
    check('amiya', d => { delete d.formRanges.guard; });
    check('typhon', d => { d.skills[0].modules.special.nearRange = 17; });
    for (const [name, pair] of Object.entries(baseLimits)) {
        for (const value of pair) {
            const d = definition('chen');
            d.base[name] = value;
            assert.equal(compileOperator(d, config.heroes.chen).base[name], value);
        }
    }
});

test('Basic attack range projects into stance and form rules, leaving independent ranges intact', () => {
    function tune(id) {
        const d = definition(id);
        d.base.range = 17;
        return compileOperator(d, config.heroes[id]);
    }
    const amiya = tune('amiya');
    assert.equal(amiya.forms1512.caster.range, 17);
    assert.equal(amiya.forms1512.guard.range, config.heroes.amiya.forms1512.guard.range);
    const typhon = tune('typhon');
    assert.equal(typhon.skills[0].nearRange, 17);
    assert.deepEqual(typhon.skills[0].farRange, config.heroes.typhon.skills[0].farRange);
    assert.match(typhon.skills[0].desc, /射程17单位/);
    const mon = tune('mon3tr');
    assert.equal(mon.mechanics170.medicalRange, 17);
    assert.equal(mon.mechanics170.meltdownRange, config.heroes.mon3tr.mechanics170.meltdownRange);
    const kal = tune('kaltsit');
    assert.equal(kal.mechanics201.doctor.range, 17);
    assert.equal(kal.mechanics201.pet.range, config.heroes.kaltsit.mechanics201.pet.range);
    for (const [id, table] of [['kaltsit', 'mechanics201'], ['viviana', 'mechanics196'], ['dusk', 'mechanics1517']]) {
        const h = tune(id);
        assert.deepEqual(h[table].base, h.base);
        assert.notEqual(h[table].base, h.base);
    }
});

test('Level one and growth use the new source in every Windows solo kit, without double counting AP', () => {
    for (const [id, original] of Object.entries(config.heroes)) {
        game.ashBeginSolo87({ ...normal, hero: id, training: true, unlocked: true, dukeUnlocked: true });
        const m = battle(), p = m.players.find(u => u.id === 'local');
        assert.equal(p.level, 1, id);
        const def = definition(id);
        const before = m.c.heroes[id];
        const keys = { hp: 120, hpPer: 7, ad: 5, adPer: 2, ap: 31, as: 0.02, asPer: 0.001, speed: 1, range: 2, armor: 3, mr: 2, haste: 5 };
        if (def.resourceKind !== 'none') Object.assign(keys, { mp: 25, mpPer: 3 });
        for (const [key, delta] of Object.entries(keys)) {
            const patch = def.shared.modeOverrides?.unity?.base;
            const target = patch && Object.hasOwn(patch, key) ? patch : def.base;
            target[key] += delta;
        }
        const changed = compileOperator(def, original);
        const cfg = { ...m.c, heroes: { ...config.heroes, [id]: changed } };
        game.ashSoloBalance123(cfg);
        function measure(h, level) {
            m.c = { ...m.c, heroes: { ...m.c.heroes, [id]: h } };
            Object.assign(p, { level, items: [], passiveLv: 0, skillLv: [1, 1, 1] });
            m.stats(p);
            return Object.fromEntries(['maxHp', 'maxMp', 'ad', 'ap', 'as', 'range', 'speed', 'armor', 'mr', 'haste'].map(k => [k, p[k]]));
        }
        for (const level of [1, 18]) {
            const a = measure(before, level);
            const b = measure(cfg.heroes[id], level);
            for (const k of ['maxHp', 'ad', 'as', 'armor', 'mr', 'speed', 'haste'])
                assert.ok(b[k] > a[k], id + ' level ' + level + ' ' + k);
            const apFactor = m.skadiHunter210(p) ? m.c.heroes.skadi.mechanics210.passive.ap : 1;
            near(b.ap - a.ap, keys.ap * apFactor, id + ' base AP counted once before passive');
            near(b.range - a.range, 2, id + ' basic attack range');
            if (id === 'ray') {
                near(b.as - a.as, keys.as + keys.asPer * (level - 1), 'Ray uses normal attack growth with ammo');
                assert.ok(changed.talents[0].desc.includes('有弹时初始攻击速度为每秒' + def.base.as + '次'));
            }
            if (id !== 'kaltsit') near(b.maxHp - a.maxHp, 120 + 7 * (level - 1), id + ' hp');
            if (def.resourceKind === 'none') assert.equal(b.maxMp, 0);
            else near(b.maxMp - a.maxMp, 25 + 3 * (level - 1), id + ' resource');
            assert.deepEqual(measure(before, level), a, id + ' restored');
        }
        assert.deepEqual(config.heroes[id].base, definition(id).base, id + ' catalog unchanged');
    }
});

test('Mon3tr uses the configured medical range during auto-target selection as well as on the HUD', () => {
    game.ashBeginSolo87({ ...normal, hero: 'mon3tr', training: true, unlocked: true });
    const m = battle(), p = m.players.find(u => u.id === 'local');
    const def = definition('mon3tr');
    def.base.range = 17;
    const hero = compileOperator(def, config.heroes.mon3tr);
    m.c = { ...m.c, heroes: { ...m.c.heroes, mon3tr: hero } };
    const scans = [], enemies = m.enemies;
    m.enemies = function (unit, radius, ...rest) {
        if (unit === p) scans.push(radius);
        return enemies.call(this, unit, radius, ...rest);
    };
    p.target = null;
    p.attackUntil = m.t + 2;
    m.tick(0.05);
    assert.equal(p.mon3tr170.mode, 'medical');
    assert.ok(scans.includes(17), 'scan radii ' + scans);
    assert.equal(p.range, 17);
    assert.equal(JSON.parse(game.ashStep(0)).units.find(u => u.id === 'local').range, 17);
});
