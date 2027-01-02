'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { compileOperator, render } = require('../../game/skills/Catalog.cjs');
const config = require('../../game/lan-config.json');
const { SkillKit, SkillText } = require('../../game/lan-core.cjs');
const { create } = require('./brush-fixture.cjs');
const { open } = require('./operator-duel.cjs');
const definition = id => structuredClone(require('../../game/skills/operators/' + id + '.json'));
function compile(id, edit = () => {}) {
    const d = definition(id);
    edit(d);
    return compileOperator(d, config.heroes[id]);
}
function active(id, edit) {
    const { m, p, u, a } = create(id);
    const hero = compile(id, edit);
    m.c = { ...m.c, heroes: { ...m.c.heroes, [id]: hero } };
    return { m, p, u, a, hero };
}

test('Stable summary IDs cover every slot, talent, alternate form and auxiliary action', () => {
    const files = fs.readdirSync(path.resolve(__dirname, '../../game/skills/operators')).filter(f => f.endsWith('.json'));
    const seen = new Set();
    for (const file of files) {
        const id = file.slice(0, -5), d = definition(id);
        const hero = compile(id);
        const entries = [...d.talents, ...d.skills, ...(d.extra ?? []), ...(d.extra202 ? [d.extra202] : []),
            ...Object.values(d.forms ?? {}).flat()];
        assert.equal(hero.desc.length, entries.length, id);
        for (const row of entries) {
            const key = row.skillId ?? row.talentId;
            assert(!seen.has(key), key);
            seen.add(key);
            const slot = d.summary.findIndex(r => r.skillId === key);
            const projected = SkillKit.find(config, id, key);
            assert.equal(hero.desc[slot], projected.desc, id + '/' + key);
            assert.doesNotMatch(projected.desc, /[{}]|NaN|undefined|Infinity|[０-９]|\d\s*(?:世界单位|码|米|单位单位)/);
        }
        assert.deepEqual(hero.desc, config.heroes[id].desc);
        assert.deepEqual(hero.textBindings, config.heroes[id].textBindings);
    }
    assert.equal(files.length, Object.keys(config.heroes).length);
});

test('Reject unbound literals, misspelled modules, unsafe or unreachable alternatives and partial summaries', () => {
    for (const [id, edit, reason] of [
        ['chen', d => d.skills[0].desc += '冷却4秒。', /Bind literal/],
        ['jian', d => d.skills[1].desc = '射程{{entry.range}}码', /Use 单位/],
        ['jian', d => d.skills[0].desc = '{{entry.rangeBonus|yards}}单位', /Use 单位/],
        ['jian', d => d.skills[1].desc = '突进{{entry.dashDistance}}', /Expected 单位/],
        ['jian', d => d.skills[1].desc = '路径宽{{modules.targeting.width}}单位单位', /Expected 单位/],
        ['eyja', d => d.skills[2].descVariants[0].desc = '半径{{entry.radius}}', /Expected 单位/],
        ['chen', d => d.skills[0].desc += '消耗２点。', /Bind literal/],
        ['silence2', d => d.skills[0].desc = '{{entry.autoHeal|if:启用:等待5秒}}', /Bind literal/],
        ['chen', d => d.skills[0].desc = '{{modules.wrong.manaCost}}', /Missing reference/],
        ['chen', d => d.skills[0].desc = '{{entry.__proto__.mana}}', /Missing text field/],
        ['chen', d => d.skills[0].desc = '{{owner.unknown|percent}}', /Missing text field/],
        ['chen', d => d.skills[0].desc = '{{entry.mana|times:entry.mana|script}}', /Invalid text operation/],
        ['eyja', d => d.skills[2].descVariants[0].when = 'entry.never', /Unreachable/],
        ['eyja', d => d.shared.modeOverrides.unity.textRules = [], /Use bound text/],
        ['nearl2', d => d.skills[2].desc = '{{mode.standard|pick:entry.mana:entry.missing}}', /Missing text field/],
        ['chen', d => d.summary.pop(), /Incomplete summary/],
        ['chen', d => d.summary[0] = d.summary[1], /Expected one stable ID/],
    ]) assert.throws(() => compile(id, edit), reason);
});

test('Equipment, Hex cards and the in-game bulletin use the same length unit as operators', () => {
    const read = name => fs.readFileSync(path.resolve(__dirname, '../../unity/Assets', name), 'utf8');
    const client = JSON.parse(read('Resources/Match/Config.bytes'));
    const hex = JSON.parse(read('Resources/Hex254/catalog.json')).cards;
    const archive = read('Scripts/Frontend/Notices/BalanceArchive.cs');
    const payload = archive.match(/string Payload = @"(.*)";/)[1].replaceAll('""', '"');
    assert(archive.includes(require('node:crypto').createHash('sha256').update(payload).digest('hex')));
    const card = id => hex.find(c => c.id === id).rules.join(' ');
    assert.match(card('C03'), /半径3单位/);
    assert.match(card('C05'), /不超过10单位/);
    for (const { id, desc, effects160 } of config.items) {
        const item = client.items.find(c => c.id === id);
        assert.equal(item.desc, desc, id);
        assert.equal(item.effects160?.text, effects160?.text, id);
    }
    assert.match(client.items.find(item => item.id === 'arena_3152').desc, /冲刺至多4\.5单位/);
    for (const text of [JSON.stringify(hex), payload, ...client.items.map(item => item.desc)])
        assert.doesNotMatch(text, /\d\s*(?:码|米|世界单位|单位单位)|(?:半径|射程|距离上限|最远|宽)\s*\d+(?:\.\d+)?(?![\d./]|\s*单位)/);
});

test('Jian keeps separate lock, dash and blink lengths with display-only rounding', () => {
    const [q, e, r] = config.heroes.jian.skills;
    assert.match(q.desc, /射程增加5\.33单位/);
    assert.match(e.desc, /自动锁定14\.67单位内.*最远14\.67单位.*宽2\.2单位/);
    assert.match(r.desc, /闪烁最多21\.33单位/);
    const next = compile('jian', d => {
        d.skills[1].modules.targeting.castRange = 11.456;
        d.skills[1].modules.movement.dashDistance = 7.125;
        d.skills[2].modules.targeting.castRange = 19.6875;
    });
    assert.equal(next.skills[1].range, 11.456);
    assert.equal(next.skills[1].dashDistance, 7.125);
    assert.equal(next.skills[2].effectiveRange, 19.6875);
    assert.match(next.skills[1].desc, /锁定11\.46单位内.*最远7\.13单位/);
    assert.match(next.skills[2].desc, /闪烁最多19\.69单位/);
    assert(next.desc.includes(next.skills[1].desc));
    assert.deepEqual(compile('jian').desc, config.heroes.jian.desc);
});

test('Lengths exclude percentages, timing, angles and unrelated steps', () => {
    const length = compileOperator.isDistanceField;
    for (const ref of ['base.range', 'modules.targeting.width', 'entry.visionRadius',
        'entry.rangeBonus', 'entry.spear.maxRange', 'entry.hitTolerance', 'entry.order.guards.pivotThreshold', 'formRanges.guard'])
        assert.equal(length('amiya', ref), true, ref);
    assert.equal(length('skadi', 'owner.mechanics210.e.final.step'), true);
    for (const ref of ['entry.summonRangeRatio', 'entry.edgeBodyRadiusRatio', 'entry.shotGap',
        'entry.angleDegrees', 'owner.mechanics149w.passive.step', 'entry.speed'])
        assert.equal(length('ceobe', ref), false, ref);
});

test('Arithmetic uses actual curves and valid zeros and rejects invalid divisions', () => {
    const entry = { base: [0, 2, 3], factor: 0.5, zero: 0, bad: [2, 3] };
    const text = t => render(t, {}, entry);
    assert.equal(text('{{entry.base|times:entry.factor|percent}}'), '0/100/150%');
    assert.equal(text('{{entry.base|divide:entry.factor}}'), '0/4/6');
    assert.equal(text('{{entry.zero|nonzero:增加:点}}'), '');
    assert.equal(text('{{entry.zero}}点'), '0点');
    assert.throws(() => text('{{entry.base|divide:entry.zero}}'), /numeric/);
    assert.throws(() => text('{{entry.base|times:entry.bad}}'), /Incompatible/);
});

test('Changing and restoring a mechanic updates cards, cross-references, summaries and actual combat', () => {
    const { m, p, hero } = active('chen', d => {
        d.shared.mechanics152.passive.naturalGain = 3;
        d.shared.mechanics152.passive.interval = 0.5;
    });
    assert.match(hero.talents[0].desc, /0\.5秒自动积累3层/);
    assert(hero.desc.includes(hero.talents[0].desc));
    for (let i = 0; i < 10; i++) m.tick(0.05);
    assert.equal(p.chen152.stacks, 3);
    const fresh = create('chen');
    for (let i = 0; i < 10; i++) fresh.m.tick(0.05);
    assert.equal(fresh.p.chen152.stacks, 0);
    assert.deepEqual(compile('chen').desc, config.heroes.chen.desc);

    const fire = active('surtr', d => { d.shared.mechanics170.passive.emberHp = 37; });
    assert.match(fire.hero.talents[0].desc, /37点/);
    fire.m.surtrStartEmber170(fire.p, fire.u);
    assert.equal(fire.p.hp, 37);
    fire.p.hp = 0;
    fire.m.surtrLethal170(fire.p, fire.u);
    assert.equal(fire.p.hp, 37);
});

test('Swire assist credit obeys the exact window displayed on her talent', () => {
    for (const [window, reward] of [[2, 0], [3, 1]]) {
        const { m, p, a, u, hero } = active('swire2', d => { d.shared.mechanics158.coins.assistWindow = window; });
        assert(hero.talents[0].desc.includes(window + '秒内'));
        m.swireCoins158(p, 0, 'init');
        const initial = p.swire158.coins;
        u.damageBy = { [p.id]: m.t - 2 };
        u.hp = 1;
        m.damage(a, u, 99999, false, true);
        assert.equal(u.alive, false);
        assert.equal(p.swire158.coins - initial, reward);
    }
});

test('Mode branches use their active value, and restoration does not overwrite the base card', () => {
    const eyja = compile('eyja', d => {
        d.shared.modeOverrides.unity.skills[2].springRide.baseDamage = [121, 243, 356];
    });
    const base = structuredClone(eyja.desc);
    const catalog = { ...config, heroes: { ...config.heroes, eyja } };
    const { m } = open('eyja', { catalog });
    const current = m.c.heroes.eyja;
    const r = current.skills[2];
    assert.match(r.desc, /121\/243\/356/);
    assert.equal(eyja.textBindings.windows.standard[r.skillId], r.desc);
    assert(current.desc.includes(r.desc));
    assert.deepEqual(eyja.desc, base);
    assert.doesNotMatch(eyja.skills[2].desc, /121\/243\/356/);
    assert.doesNotMatch(open('eyja').m.c.heroes.eyja.skills[2].desc, /121\/243\/356/);
    const nearl = compile('nearl2', d => { d.shared.modeOverrides.local.mechanics167.r.shield = 0.37; });
    const standard = SkillText.applyLayer(nearl, 'local', true);
    const practice = SkillText.applyLayer(standard, 'nonStandard', false);
    assert.match(standard.skills[2].desc, /37%/);
    assert.doesNotMatch(practice.skills[2].desc, /37%/);
});

test('Auxiliary healing, off-slot talent descriptions and alternate forms resolve from their own sources', () => {
    const medic = compile('silence2', d => {
        d.extra[0].modules.special.healMaxHealthPerSecond = 0.035;
        d.extra[0].modules.timing.duration = 6;
    });
    assert.match(medic.extraSkills[0].desc, /3\.5%.*21%/);
    assert(medic.desc.includes(medic.extraSkills[0].desc));
    const h = compile('logos', d => { d.skills[0].mechanism.values.enhancedBoltsPerSecond = 7; });
    assert.match(h.talents[1].desc, /7道咒言/);
    assert(h.desc.includes(h.talents[1].desc));
    const form = compile('amiya', d => { d.forms.medic[1].modules.targeting.castRange = 17; });
    assert.match(form.forms1512.medic.skills[1].desc, /17单位内/);
    assert.equal(form.skills[1].desc, config.heroes.amiya.skills[1].desc);
});

test('A one-hit finisher avoids a fictional zero-hit phase; sustain curves must cover the skill rank count', () => {
    const only = compile('chen', d => { d.skills[2].modules.sequence.tickCount = 1; });
    assert.match(only.skills[2].desc, /连续斩击1次.*末段造成/s);
    assert.doesNotMatch(only.skills[2].desc, /前0段/);
    assert.throws(() => compile('chen', d => {
        d.skills[0].modules.sustain = { baseHeal: [10, 20, 30, 40] };
    }), /Rank count for baseHeal/);
    const heal = compile('chen', d => {
        d.skills[0].modules.sustain = { baseHeal: [10, 20, 30, 40, 50] };
        d.skills[0].desc = '回复{{modules.sustain.baseHeal}}点生命值。';
    });
    assert.equal(heal.skills[0].desc, '回复10/20/30/40/50点生命值。');
});

test('Divided sweeps, volley totals and repeated neuro triggers do not assume a default hit count', () => {
    const knight = compile('viviana', d => { d.skills[1].mechanism.values.strikes = 4; });
    assert.match(knight.skills[1].desc, /4段横扫.*5\/6\/7\/8\/9（\+12\.5%源石技艺强度）/);
    const angel = compile('exusiai', d => { d.skills[2].modules.special.volleySize = 2; });
    assert.match(angel.skills[2].desc, /每轮连射2发.*76\/84\/92%攻击力/);
    const neuro = compile('dionysus', d => { d.talents[0].modules.special.immunity = 0.4; });
    assert.match(neuro.skills[2].desc, /0\.4秒内不再积累/);
    assert.doesNotMatch(neuro.skills[2].desc, /最多触发一次/);
});

test('Fixed and speed-based knife magazines describe the actual cap and the Yan reload', () => {
    for (const [scaled, ammo, cap, bonus] of [[true, 10, 20, 6], [false, 10, 20, 3], [true, 15, 8, 5]]) {
        const {m, p, hero} = active('ceobe', d => {
            Object.assign(d.skills[1].mechanism.values, { ammo, ammoCap194: cap, ammoByCastAttackSpeed194: scaled });
        });
        p.as = 10;
        const magazine = m.ceobeAmmo194(p);
        assert.equal(magazine, scaled ? Math.max(ammo, cap) : ammo);
        const text = hero.skills[1].desc;
        assert.ok(text.includes(scaled ? '施放时按攻击速度装填' : '施放时固定装填基础弹量'));
        assert.ok(text.includes('按攻击速度装填时，'));
        assert.ok(text.includes('最多' + bonus + '发'));
    }
});
