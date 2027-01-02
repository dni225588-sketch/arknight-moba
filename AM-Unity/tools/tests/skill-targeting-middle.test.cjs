'use strict';

const {test} = require('node:test');
const assert = require('node:assert/strict');
const {compileOperator} = require('../../game/skills/Catalog.cjs');
const {heroes} = require('../../game/lan-config.json');
const {create, skill} = require('./brush-fixture.cjs');
const {near} = require('./windows-match-fixture.cjs');

function compile(id, edit) {
    const source = structuredClone(require('../../game/skills/operators/' + id + '.json'));
    edit(source);
    return compileOperator(source, heroes[id]);
}

// Compile a local edit, then use that exact catalogue for the command and the simulation.
function cast(id, slot, edit, ticks = 0) {
    const hero = compile(id, edit);
    const {m, p, u} = create(id);
    m.c = {...m.c, heroes:{...m.c.heroes, [id]:hero}};
    for (const h of m.players) Object.assign(h, {bot:false, target:null, dest:null, path:null, goal:null});
    Object.assign(p, {x:0, z:0});
    Object.assign(u, {x:4, z:1});
    assert.equal(skill(slot, {x:26, z:0}), 'ok');
    for (let n = 0; n < ticks; n++) m.tick(.05);
    const events = action => m.events.filter(e => e.from === p.id && e.action === action);
    return {hero, row:hero.skills[slot], p, u, events};
}

test('Exusiai R and Schwarz E use one dash length for the guide, text and movement', () => {
    const ex = cast('exusiai', 2, d => d.skills[2].modules.targeting.dash = 2);
    assert.equal(ex.row.range, 2);
    near(ex.p.x, 2, 'mission dash');
    assert.match(ex.row.desc, /位移最多2单位/);
    const black = cast('schwarz', 1, d => d.skills[1].modules.targeting.castRange = 2.2);
    assert.equal(black.row.range, 2.2);
    near(black.p.x, 2.2, 'short dash');
    assert.match(black.row.desc, /位移最多2\.2单位/);
});

test('Wang board, Dusk landing and Mudrock aura use their projected dimensions', () => {
    const board = cast('wang', 2, d => d.skills[2].modules.targeting.radius = 4);
    assert.equal(board.row.radius, 4);
    assert.equal(board.events('boardWarning')[0].half, 4);
    assert.match(board.row.desc, /边长8单位的方形棋盘/);
    const ink = cast('dusk', 1, d => d.skills[1].modules.targeting.castRange = 7);
    assert.equal(ink.row.range, 7);
    near(ink.events('eWarning')[0].x, 7, 'ink landing');
    assert.match(ink.row.desc, /在7单位内指定落点/);
    const hammer = cast('mudrock', 1, d => d.skills[1].modules.targeting.radius = 2, 6);
    assert.equal(hammer.row.range, 2);
    assert.equal(hammer.row.radius, 2);
    near(hammer.events('hammer')[0].radius, 2, 'hammer');
});

test('Swire projectile width controls actual lateral hits at one unit from the axis', () => {
    for (const width of [0, 3]) {
        const run = cast('swire2', 2, d => d.skills[2].modules.targeting.width = width, 8);
        assert.equal(run.row.width, width);
        assert.equal(run.hero.mechanics158.r.projectileWidth, width);
        assert.equal(run.events('coinHit').some(e => e.to === run.u.id), width > 0);
    }
});

test('W guide uses diameter for Q and derives a radian spread from asymmetric R shots', () => {
    const run = cast('cqbw', 2, d => {
        d.skills[0].modules.projectile.collisionRadius = .75;
        d.skills[2].mechanism.values.angles = [-11, 23];
    });
    assert.equal(run.hero.skills[0].width, 1.5);
    assert.equal(run.hero.mechanics1514.q.collisionRadius, .75);
    near(run.row.angle, 34 * Math.PI / 180, 'fan spread');
    assert.match(run.row.desc, /投出2枚炸弹/);
    const shots = run.events('launch');
    assert.equal(shots.length, 2);
    for (const [i, angle] of [-11, 23].entries()) {
        near(shots[i].tx, 25 * Math.cos(angle * Math.PI / 180), 'shot x');
        near(shots[i].tz, 25 * Math.sin(angle * Math.PI / 180), 'shot z');
    }
    assert.throws(() => compile('cqbw', d => d.skills[2].mechanism.values.angles = []), /angles/i);
});

test('Independent forms bind their actual rules without changing caster or another form', () => {
    const hero = compile('amiya', d => {
        Object.assign(d.forms.guard[1].modules.targeting, {castRange:3, width:1.5});
        d.forms.guard[2].modules.targeting.castRange = 8;
        Object.assign(d.forms.medic[1].modules.targeting, {castRange:11, radius:0});
        d.forms.medic[2].modules.targeting.castRange = 6;
    });
    assert.deepEqual(hero.forms1512.caster, heroes.amiya.forms1512.caster);
    const {e, r} = hero.mechanics1512;
    assert.deepEqual([e.guard.range, e.guard.width, r.guard.range], [3, 1.5, 8]);
    assert.deepEqual([e.medic.range, e.medic.radius, r.medic.range], [11, 0, 6]);
    assert.match(hero.forms1512.medic.skills[1].desc, /在11单位内指定位置.*治疗半径0单位/);
});

test('Text follows rank scaling, sentry radius, zero hit padding and mode-independent width', () => {
    const ines = compile('ines', d => {
        d.skills[0].modules.targeting.radius = 6;
        d.skills[1].modules.targeting.rangeBonus149q = 0;
        d.skills[2].modules.targeting.castRange = 12;
        d.skills[2].modules.special.rangePerRank = 3;
    });
    assert.equal(ines.mechanics149q.eRangeBonus, 0);
    assert.match(ines.skills[2].desc, /12\/15\/18单位内.*半径6单位/);
    const trap = compile('haruka', d => d.skills[1].modules.projectile.hitPadding = 0);
    assert.equal(trap.mechanics149y.e.hitPadding, 0);
    assert.match(trap.skills[1].desc, /0单位容差.*不超过2.4/);
    const echo = compile('dionysus', d => {
        d.skills[0].modules.targeting.width = 3;
        d.skills[1].modules.targeting.radius = 6;
    });
    assert.equal(echo.skills[0].radius, 3);
    assert.match(echo.skills[0].desc, /宽度3单位，两侧命中容差各1单位/);
    assert.equal(echo.mechanics1511.eRadius, 6);
    assert.equal(echo.modeOverrides.unity.skills[0].range, heroes.dionysus.modeOverrides.unity.skills[0].range);
});
