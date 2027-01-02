'use strict';
// Authoring format -> compact existing engine fields. Both the server and Unity
// use these projections. The editor need never infer a meaning from a legacy key.
const assert = require('node:assert/strict');
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const timing = new Set([
    'cooldown',
    'cooldowns',
    'cooldownReductionPerRank',
    'windup',
    'duration',
    'interval',
    'recharge',
    'shotGap',
    'castInterval',
    'chargeTime',
    'channel',
    'recastTime',
    'recastWindow',
    'recastGap',
    'recovery',
    'internalCooldown',
]);
const targeting = new Set([
    'castRange',
    'minRange',
    'width',
    'radius',
    'shape',
    'self',
    'angleDegrees',
    'angleRadians',
    'speed',
    'aoe',
    'attackRange',
    'impactRadius',
    'maxTargets',
    'rangeBonus149q',
    'hitTolerance',
    'dash',
]);
const cost = new Set([
    'manaCost',
    'manaRanks',
    'blood',
    'forceBlood',
    'manaRefund',
    'charges',
    'maxCharges',
    'ammo',
    'healthCostRatio',
    'healthCostPerTick',
    'maxCharges195',
]);
const display = new Set([
    'anim',
    'animation',
    'color',
    'animEnd',
    'animScale',
    'displayName195',
    'nativeAnimation195',
]);
const damage = new Set([
    'baseDamage',
    'attackDamageRatio',
    'abilityPowerRatio',
    'bonusAttackDamageRatio',
    'targetMissingHealthRatio',
    'sourceMissingHealthRatio',
    'attackRatio',
    'attackGrowth',
    'ratioGrowth',
    'physical',
    'magic',
    'physicalAd',
    'magicAd',
    'base',
    'ad',
    'ap',
    'damageType',
    'damagePerRank',
]);
const control = new Set(['slowRatio', 'slowDuration', 'stunDuration', 'rootDuration', 'airDuration', 'blindDuration']);
const sustain = new Set([
    'baseHeal',
    'baseShield',
    'healAdRatio',
    'shieldAdRatio',
    'shieldHpRatio',
    'healMaxHealthRatio',
    'healPerSecondRatio',
    'damageReduction',
    'healing',
    'shield',
    'heal',
    'healPerLevel',
    'healMultiplier',
]);
const stacks = new Set([
    'maxStacks',
    'initialStacks',
    'damageRatioPerStack',
    'attackPerStack',
    'maxHits',
    'triggerHits',
    'decayDelay',
    'decayInterval',
    'decayPerSecond',
    'stackDuration',
    'threshold',
    'attackCount',
    'tickCount',
]);
const modifiers = new Set([
    'attackSpeedRatio',
    'attackSpeedGrowth',
    'attackSpeedCap',
    'attackSpeedMultiplier',
    'attackIntervalMultiplier',
    'minAttackInterval',
    'moveSpeedMultiplier',
    'moveSpeedFlat',
    'speedMultiplier',
    'damageTakenMultiplier',
    'dodgeChance',
    'attackBonus',
    'armorBonus',
    'criticalMultiplier',
    'moveDuration',
    'hasteDuration',
    'cooldownReduction',
    'allyAttackSpeedRatio',
    'enemyAttackSpeedReduction',
    'enemyAttackReduction',
]);
const summon = new Set(['summonCap', 'summonHealthRatio', 'summonDuration', 'summonCount', 'summonRange']);
const movement = new Set([
    'dashDistance',
    'dashSpeed',
    'behindDistance',
    'stopDistance',
    'returnSpeed',
    'returnWindow',
]);
const projectile = new Set([
    'projectileSpeed',
    'projectileRadius',
    'minFlightTime',
    'flightTime',
    'hitPadding',
    'collisionRadius',
]);
const ai = new Set(['aiMinRange', 'aiPursuitMargin', 'aiFinishWindow']);
const extraFields = {
    damage: [
        'finalWeight',
        'onHitRatio',
        'damageMultiplier',
        'basicMultiplier',
        'damageGrowth',
        'damageRatio',
        'nonHeroMultiplier',
        'pulseAdRatio',
        'coneAdRatio',
        'pathAdRatio',
        'repeatDamageMultiplier',
        'splashAdRatio',
        'outerAdRatio',
        'coneAdGrowth',
        'outerAdGrowth',
        'damageAdRatio',
        'damageApRatio',
        'slashAdRatio',
        'jumpBonusAdRatio',
    ],
    control: ['knockbackDistance', 'wallStun', 'airborneDuration', 'slowPerRank', 'shiverDuration', 'frostDuration'],
    cost: ['energyCost', 'initialCharges', 'teamCostCap', 'teamCostPerHit', 'ammoCap', 'neuroGain'],
    targeting: [
        'auraRadius',
        'splashRadius',
        'returnRadius',
        'empoweredRange',
        'rangeBonus',
        'maxHealTargets',
        'visionRadius',
    ],
    timing: [
        'minCooldown',
        'triggerInterval',
        'markDuration',
        'revealDuration',
        'castLock',
        'minDuration',
        'tickInterval',
        'outOfCombatDelay',
        'reloadInterval',
        'rechargeInterval',
        'refundInterval',
        'refundDuration',
        'stealthDuration',
    ],
    sustain: ['healInterval', 'shieldDuration', 'attackHealRatio', 'lowHealthRatio', 'allyHealRatio'],
};
const modules = {
    timing,
    targeting,
    cost,
    damage,
    control,
    sustain,
    stacks,
    modifiers,
    movement,
    projectile,
    summon,
    ai,
    display,
};
for (const [kind, names] of Object.entries(extraFields)) for (const key of names) modules[kind].add(key);
const aliases = { castRange: 'range', manaCost: 'mana', cooldown: 'cd', angleDegrees: 'angle', angleRadians: 'angle' };
const unsafe = new Set(['__proto__', 'prototype', 'constructor']);
const number = x => typeof x === 'number' && Number.isFinite(x);
const nonnegative = x => number(x) && x >= 0;
const metadata = new Set([
    'label',
    'kind',
    'innate',
    'on',
    'aggro170',
    'effects',
    'castHandler',
    'autoLevels',
    'maxLevel',
    'toggle',
    'walk',
]);

function fields(record) {
    const out = {};
    const bound = new Set(Object.values(record.mechanism?.bind ?? {}));
    for (const [type, data] of Object.entries(record.modules)) {
        if (type === 'references') {
            assert(
                Array.isArray(data) && data.length > 0 && data.every(p => typeof p === 'string'),
                'Invalid references'
            );
            continue;
        }
        assert(data && typeof data === 'object' && !Array.isArray(data), 'Invalid ' + type + ' module');
        if (type === 'placement') {
            for (const group of [data.initial, data.group])
                assert(
                    Array.isArray(group) &&
                        group.length &&
                        group.every(p => Array.isArray(p) && p.length === 2 && p.every(number)),
                    'Expected [x,z] placement coordinates'
                );
            if (!bound.has(type)) out.placement = data;
            continue;
        }
        if (type === 'sequence') {
            const { tickCount, windup = 0, interval, duration } = data;
            assert(
                Number.isSafeInteger(tickCount) &&
                    tickCount > 0 &&
                    nonnegative(interval) &&
                    (tickCount === 1 || interval > 0) &&
                    nonnegative(windup) &&
                    nonnegative(duration) &&
                    windup + (tickCount - 1) * interval <= duration + 1e-8,
                'Invalid tick sequence'
            );
            if (record.sequenceOutput !== false) out.sequence = data;
            continue;
        }
        assert(own(modules, type) || type === 'special', 'Unknown module ' + type);
        for (const [name, value] of Object.entries(data)) {
            assert(type === 'special' || modules[type].has(name), 'Unknown ' + type + ' field ' + name);
            if (
                type !== 'special' &&
                type !== 'display' &&
                !['shape', 'self', 'damageType'].includes(name) &&
                !(name === 'duration' && record.toggle === true && value === null)
            ) {
                const values = [value].flat();
                assert(values.length && values.every(number), 'Invalid numeric field ' + name);
                if (
                    [
                        'cooldown',
                        'cooldowns',
                        'manaCost',
                        'manaRanks',
                        'castRange',
                        'windup',
                        'duration',
                        'radius',
                        'width',
                        'interval',
                        'minRange',
                        'slowDuration',
                        'stunDuration',
                        'maxStacks',
                        'charges',
                        'ammo',
                        'ammoCap',
                        'tickCount',
                    ].includes(name)
                )
                    assert(values.every(nonnegative), 'Negative ' + name);
                if (
                    [
                        'maxStacks',
                        'charges',
                        'ammo',
                        'ammoCap',
                        'tickCount',
                        'attackCount',
                        'triggerHits',
                        'maxTargets',
                    ].includes(name)
                )
                    assert(values.every(Number.isSafeInteger), 'Expected an integer for ' + name);
                if (
                    record.maxRank &&
                    Array.isArray(value) &&
                    [
                        'baseDamage',
                        'baseHeal',
                        'baseShield',
                        'heal',
                        'healing',
                        'shield',
                        'healAdRatio',
                        'shieldAdRatio',
                        'shieldHpRatio',
                        'healMaxHealthRatio',
                        'healPerSecondRatio',
                        'attackDamageRatio',
                        'abilityPowerRatio',
                        'bonusAttackDamageRatio',
                        'cooldowns',
                        'manaRanks',
                        'physical',
                        'magic',
                        'physicalAd',
                        'magicAd',
                    ].includes(name)
                )
                    assert.equal(value.length, record.maxRank, 'Rank count for ' + name);
            }
            if (bound.has(type + '.' + name)) continue;
            const key = record.engineKeys?.[name] ?? aliases[name] ?? name;
            assert(!own(out, key) && !unsafe.has(key) && !unsafe.has(name), 'Duplicate or unsafe field ' + key);
            out[key] = value;
        }
    }
    for (const name of Object.keys(record.engineKeys || {}))
        assert(
            Object.values(record.modules).some(m => own(m, name)),
            'Stale projection ' + name
        );
    return out;
}
function numericTree(value, path) {
    if (typeof value === 'number') assert(Number.isFinite(value), 'Non-finite ' + path);
    if (value && typeof value === 'object')
        for (const [k, v] of Object.entries(value)) {
            assert(!unsafe.has(k), 'Unsafe property ' + k);
            if (/(?:interval|period|everySeconds)$/i.test(k) && typeof v === 'number') {
                const once = k === 'interval' && value.tickCount === 1;
                assert(once ? v >= 0 : v > 0, 'Invalid repetition time ' + path + '.' + k);
            }
            if (k === 'segmentOffsets')
                assert(
                    Array.isArray(v) && v.length && v.every((x, i) => nonnegative(x) && (!i || x >= v[i - 1])),
                    'Invalid hit times ' + path
                );
            if (k === 'projectileSpeed') assert(number(v) && v > 0, 'Invalid projectile speed ' + path);
            if (k === 'minFlightTime') assert(nonnegative(v), 'Invalid flight time ' + path);
            if (k === 'stacksPerHit') assert(Number.isSafeInteger(v) && v >= 0, 'Invalid stacksPerHit');
            if (k === 'tickCount') assert(Number.isSafeInteger(v) && v > 0, 'Invalid tickCount ' + path);
            numericTree(v, path + '.' + k);
        }
}
// Required projected inputs for each composable effect. The same effect may
// be fed by a flat skill, a shared rule, or a compatibility projection.
const effectInputs = {
    timedBuff: ['duration'],
    chargedAttacks: ['duration', 'attackCount'],
    guard: ['duration|sequence', 'damageReduction'],
    healthShield: ['duration', 'shieldHpRatio'],
    anchorLine: ['width', 'lineBase', 'lineAdRatio', 'markDistance', 'markDuration', 'anchorRefund'],
    placeAnchor: ['width', 'base', 'ad', 'returnWindow', 'returnRadius', 'returnAdRatio'],
    artsArea: ['radius', 'ad'],
    endIgnition: [],
    injector: ['width', 'speed', 'charges', 'recharge', 'healAdRatio'],
    healArea: ['radius', 'healAdRatio'],
    medicineBurst: ['radius', 'damageAdRatio'],
    slowArea: ['radius', 'slowDuration', 'slowRatio'],
    physicalArea: ['radius', 'baseDamage', 'attackDamageRatio|pulseAdRatio'],
    rush: ['hasteDuration', 'moveBonus'],
    poisonDash: ['radius', 'baseDamage', 'attackDamageRatio', 'slowDuration', 'stunDuration'],
    coneStrike: ['angle', 'coneAdRatio'],
    startField: ['interval'],
    primeStrike: ['charges', 'strikeCounts', 'strikeRatios', 'healthThresholds'],
    bloodShield: [],
    multiSlash: ['sequence', 'angle', 'auraRadius', 'finalWeight', 'coneAdRatio', 'coneAdGrowth',
        'outerAdRatio', 'outerAdGrowth'],
};

function checkRankFields(record, raw) {
    const { maxRank } = record;
    assert(Number.isSafeInteger(maxRank) && maxRank > 0, 'Invalid maxRank');
    if (raw.effects !== undefined) {
        assert(Array.isArray(raw.effects) && raw.effects.length, 'Empty effect sequence');
        for (const effect of raw.effects) {
            assert(own(effectInputs, effect), 'Unregistered effect ' + effect);
            for (const input of effectInputs[effect])
                assert(input.split('|').some(k => raw[k] != null), 'Missing ' + input + ' for ' + effect);
        }
    }
    for (const name of [
        'cd',
        'cooldowns',
        'mana',
        'manaRanks',
        'cdRanks250',
        'manaRanks250',
        'blood',
        'baseDamage',
        'activeAdRatio',
        'activeApRatio',
        'attackDamageRatio',
        'bonusAdRatio',
        'punchBase',
    ]) {
        const value = raw[name];
        if (value === undefined) continue;
        if (Array.isArray(value)) assert.equal(value.length, maxRank, 'Ranks for ' + name);
        const positive = /^(cd|cooldown|mana|blood)/.test(name);
        assert([value].flat().every(positive ? nonnegative : number), 'Invalid ' + name);
    }
    if (raw.autoLevels)
        assert(
            raw.autoLevels.length === maxRank &&
                raw.autoLevels.every((n, i, a) => Number.isInteger(n) && n > 0 && (!i || n > a[i - 1])),
            'Invalid unlock ranks'
        );
    for (const name of [
        'interval',
        'duration',
        'windup',
        'radius',
        'width',
        'range',
        'recharge',
        'chargeTime',
        'shotGap',
    ]) {
        if (name === 'duration' && raw.toggle === true && raw.duration === null) continue;
        if (raw[name] !== undefined) assert([raw[name]].flat().every(nonnegative), 'Invalid ' + name);
    }
    if (raw.tickCount != null) assert(Number.isSafeInteger(raw.tickCount) && raw.tickCount > 0, 'Invalid tickCount');
    if (raw.finalWeight != null) assert(number(raw.finalWeight) && raw.finalWeight > 0, 'Invalid finalWeight');
    if (raw.strikeCounts || raw.strikeRatios) {
        const { healthThresholds: t, strikeCounts: c, strikeRatios: r } = raw;
        assert(
            Array.isArray(t) && t.every((x, i) => nonnegative(x) && x <= 1 && (!i || x > t[i - 1])),
            'Expected ascending health thresholds'
        );
        assert(
            Array.isArray(c) && Array.isArray(r) && c.length === t.length + 1 &&
                r.length === c.length &&
                c.every(v => Number.isSafeInteger(v) && v > 0) &&
                r.every(nonnegative),
            'Invalid strike tiers'
        );
    }
    for (const key of ['slowRatio', 'damageReduction'])
        if (raw[key] != null)
            assert(
                [raw[key]].flat().every(x => nonnegative(x) && x <= 1),
                'Invalid ' + key
            );
}

// Resolve shared sources only after all definitions have been assembled. References
// are relative to a single operator. They never evaluate arbitrary expressions.
function lookup(root, path) {
    let v = root;
    for (const key of path.split('.')) {
        assert(v != null && own(v, key) && !unsafe.has(key), 'Missing reference ' + path);
        v = v[key];
    }
    return v;
}
// Compatibility summaries are derived from the same geometry or hit schedule
// that the simulation reads. Only these operations are permitted in JSON.
function project(root, rule) {
    if (typeof rule === 'string') return lookup(root, rule);
    const input = lookup(root, rule.from);
    if (rule.op === 'degrees' && number(input)) return (input * 180) / Math.PI;
    if (rule.op === 'scale' && number(input)) {
        assert(number(rule.factor) && rule.factor > 0 && number(input * rule.factor), 'Invalid geometry scale');
        return input * rule.factor;
    }
    if (rule.op === 'spreadRadians') {
        assert(Array.isArray(input) && input.length > 0 && input.every(number), 'Invalid shot angles');
        const spread = Math.max(...input) - Math.min(...input);
        assert(spread <= 360, 'Invalid shot spread');
        return (spread * Math.PI) / 180;
    }
    if (rule.op === 'round' && number(input)) {
        assert(Number.isInteger(rule.digits) && rule.digits >= 0 && rule.digits <= 10, 'Invalid display precision');
        return Number(input.toFixed(rule.digits));
    }
    if (rule.op === 'count' && Array.isArray(input)) return input.length;
    if (rule.op === 'sumHits') {
        const offsets = lookup(root, rule.offsets);
        assert(Array.isArray(offsets) && offsets.length, 'Missing hit schedule');
        const sum = v => {
            assert(number(v), 'Invalid hit amount');
            return v * offsets.length;
        };
        return Array.isArray(input) ? input.map(sum) : sum(input);
    }
    throw Error('Invalid derived value ' + rule.op);
}
// A shared target must already have a parent in the operator definition.
// Only create missing leaves. This never overrides another skill's binding.
function bindShared(shared, bindings, modules) {
    assert(typeof bindings === 'object' && !Array.isArray(bindings), 'Invalid shared bindings');
    for (const [target, rule] of Object.entries(bindings)) {
        const parts = target.split('.');
        const field = parts.pop();
        assert(parts.length && /^[a-zA-Z]\w*$/.test(field) && !unsafe.has(field), 'Invalid shared target ' + target);
        const parent = lookup(shared, parts.join('.'));
        assert(parent && typeof parent === 'object' && !Array.isArray(parent) && !own(parent, field),
            'Duplicate or invalid shared binding ' + target);
        const value = project(modules, rule);
        assert(number(value) || (Array.isArray(value) && value.length && value.every(number)),
            'Invalid numeric shared binding ' + target);
        parent[field] = value;
    }
}
// This dependency-free factory is also embedded in the LAN / Unity core by
// build-skills.cjs. It handles data paths and a closed set of operations only.
const operatorLimits = Object.freeze({ damageReductionCap: 0.65, attackSpeedCap: 2.5, defaultSlow: 0.4, linePadding: 0.9, passiveAttack: 2, yanAmmoRatio: 0.3 });
function createSkillText(limits) {
    const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
    const uid = row => row.skillId ?? row.talentId;
    function check(ok, reason) {
        if (!ok) throw Error(reason);
    }
    function read(scope, path) {
        let value = scope;
        for (const key of path.split('.')) {
            check(/^\w+$/.test(key) && !['constructor', 'prototype', '__proto__'].includes(key) &&
                value != null && own(value, key), 'Missing text field ' + path);
            value = value[key];
        }
        return value;
    }
    function render(template, owner, entry, modules, maxRank, standard = true, globals = {}) {
        const scope = { owner, entry, modules, mode: { standard }, global: { ...globals, ...limits } };
        const text = template.replace(/\{\{([^{}]+)\}\}/g, (_, token) => {
            const [ref, ...filters] = token.split('|');
            let value = read(scope, ref);
            let separator = '/', suffix = '', each = '', prefix = '', ending = '';
            function nums(v) {
                const list = Array.isArray(v) ? v : [v];
                check(list.length && list.every(Number.isFinite), 'Expected numeric text value at ' + token);
                return list;
            }
            function combine(arg, calc) {
                const left = nums(value), right = nums(arg);
                check(left.length === right.length || left.length === 1 || right.length === 1,
                    'Incompatible text curves at ' + token);
                value = Array.from({ length: Math.max(left.length, right.length) }, (_, i) =>
                    calc(left[left.length === 1 ? 0 : i], right[right.length === 1 ? 0 : i]));
            }
            function ranks(step, calc) {
                const values = nums(value);
                check(Number.isInteger(maxRank) && maxRank > 0 && values.length === 1 && Number.isFinite(step),
                    'Invalid rank curve at ' + token);
                value = Array.from({ length: maxRank }, (_, i) => calc(values[0], i * step));
            }
            for (const filter of filters) {
                const [op, param, other, ...rest] = filter.split(':');
                const count = ['if', 'pick', 'nonzero'].includes(op) ? 2 :
                    ['times', 'plus', 'minus', 'divide', 'maximum', 'ranks'].includes(op) ? 1 : 0;
                check(!rest.length && (param !== undefined) === (count >= 1) && (other !== undefined) === (count === 2),
                    'Invalid text operation ' + filter);
                switch (op) {
                    case 'if':
                    case 'pick':
                        check(typeof value === 'boolean', 'Expected boolean at ' + token);
                        if (op === 'if') return value ? param : other;
                        // Check both paths even if the current mode selects only one.
                        value = [read(scope, param), read(scope, other)][value ? 0 : 1];
                        break;
                    case 'nonzero':
                        if (nums(value).every(n => n === 0)) return '';
                        prefix = param;
                        ending = other;
                        break;
                    case 'compact': {
                        const ns = nums(value);
                        if (ns.every(v => v === ns[0])) value = ns[0];
                        break;
                    }
                    case 'points': value = nums(value).map(n => n * 100); break;
                    case 'names':
                        check(Array.isArray(value), 'Expected operator IDs at ' + ref);
                        return value.map(id => read(scope, 'global.names.' + id)).join('、');
                    case 'count':
                        check(Array.isArray(value), 'Expected list at ' + ref);
                        value = value.length;
                        break;
                    case 'multiple':
                        check(Number.isFinite(value), 'Expected multiplier at ' + ref);
                        return value === 2 ? '双倍' : Number(value.toFixed(8)) + '倍';
                    case 'ranks': ranks(read(scope, param), (a, b) => a + b); break;
                    case 'rangeRanks': ranks(entry.rangePerRank, (a, b) => a + b); break;
                    case 'cooldowns': ranks(entry.cooldownReductionPerRank, (a, b) => a * (1 - b)); break;
                    case 'scaledPercent':
                        ranks(entry.ratioGrowth, (a, b) => a * (1 + b));
                        value = value.map(v => v * 100);
                        suffix = '%';
                        break;
                    case 'times': combine(read(scope, param), (a, b) => a * b); break;
                    case 'plus': combine(read(scope, param), (a, b) => a + b); break;
                    case 'minus': combine(read(scope, param), (a, b) => a - b); break;
                    case 'divide': combine(read(scope, param), (a, b) => a / b); break;
                    case 'maximum': combine(read(scope, param), (a, b) => Math.max(a, b)); break;
                    case 'bonusRange': combine(owner.range, (a, b) => a + b); break;
                    case 'paddedRadius': combine(modules?.projectile?.hitPadding ?? entry.hitPadding, (a, b) => a + b); break;
                    case 'plusOne': value = nums(value).map(n => n + 1); break;
                    case 'previous':
                    case 'minusOne': value = nums(value).map(n => n - 1); break;
                    case 'half': value = nums(value).map(n => n / 2); break;
                    case 'double': value = nums(value).map(n => n * 2); break;
                    case 'hundredth': value = nums(value).map(n => n / 100); break;
                    case 'ceil': value = nums(value).map(Math.ceil); break;
                    case 'floor': value = nums(value).map(Math.floor); break;
                    case 'round2': value = nums(value).map(n => Number(n.toFixed(2))); break;
                    case 'degrees': value = nums(value).map(n => n * 180 / Math.PI); suffix = '°'; break;
                    case 'range':
                    case 'arrow': {
                        const ns = nums(value);
                        value = [ns[0], ns[ns.length - 1]];
                        separator = op === 'range' ? '～' : '→';
                        break;
                    }
                    case 'reduction': value = nums(value).map(n => (1 - n) * 100); suffix = '%'; break;
                    case 'percent': value = nums(value).map(n => n * 100); suffix = '%'; break;
                    case 'percentEach': value = nums(value).map(n => n * 100); each = '%'; break;
                    default: throw Error('Invalid text operation ' + op);
                }
            }
            return prefix + nums(value).map(v => Number(v.toFixed(8)) + each).join(separator) + suffix + ending;
        });
        check(!/[{}]/.test(text), 'Invalid description template ' + template);
        return text;
    }

    // Curves replace the whole array. Slots are sparse overlays by index.
    function merge(base, patch) {
        const result = { ...base };
        for (const [key, value] of Object.entries(patch)) {
            check(key !== 'textRules' && key !== 'desc' && key !== 'textBindings', 'Use bound text in mode overrides');
            if (Array.isArray(value)) {
                result[key] = ['skills', 'talents', 'extraSkills'].includes(key) && Array.isArray(base?.[key])
                    ? base[key].map((row, i) => value[i] ? merge(row, value[i]) : row)
                    : value.slice();
            } else if (value && typeof value === 'object') result[key] = merge(base?.[key], value);
            else result[key] = value;
        }
        return result;
    }
    function project(hero, standard = true, selected) {
        const plan = hero.textBindings;
        if (!plan?.rows) return hero;
        const rendered = {};
        function copy(entry) {
            const id = uid(entry), rule = plan.rows[id];
            check(rule, 'Missing description for ' + id);
            const variant = rule.variants?.find(v => v.when.split('.').reduce((o, key) => o && own(o, key) ? o[key] : null, { owner: hero, entry }));
            try {
                if (variant && selected) selected.add(variant);
                const desc = render(variant?.desc ?? rule.desc, hero, entry, null, rule.rank, standard, plan.globals);
                rendered[id] = desc;
                return { ...entry, desc };
            } catch (e) {
                throw Error(hero.key + '/' + id + ' ' + e.message);
            }
        }
        const next = { ...hero, skills: hero.skills.map(copy), talents: hero.talents.map(copy) };
        if (hero.extraSkill202) next.extraSkill202 = copy(hero.extraSkill202);
        if (hero.extraSkills) next.extraSkills = hero.extraSkills.map(copy);
        if (hero.forms1512) {
            next.forms1512 = {};
            for (const [key, form] of Object.entries(hero.forms1512))
                next.forms1512[key] = { ...form, skills: form.skills.map(copy) };
        }
        next.desc = plan.summary.map(id => rendered[id]);
        return next;
    }
    function applyLayer(hero, name, standard, selected) {
        const patch = hero.modeOverrides?.[name];
        return patch ? project(merge(hero, patch), standard, selected) : hero;
    }
    return { render, limits, project, applyLayer };
}
const SkillText = createSkillText(operatorLimits);
const { render } = SkillText;

// Resolve authoring paths once. A mode may change the actual mechanism field
// even if the module value and the original Chinese sentence are unchanged.
// All playfield lengths use the same x/z coordinates. Match complete field
// names, never a substring such as "range" in summonRangeRatio.
const lengthFields = new Set([
    'range', 'radius', 'width', 'length', 'distance', 'reach', 'vision', 'aoe',
    'rangeAdd', 'rangeBonus', 'rangeBonus149q', 'attackRangeBonus', 'rangePerRank',
    'radiusPerLevel', 'widthPerLevel', 'landingRadii', 'hitTolerance', 'hitPadding',
    'mapPadding', 'linePadding', 'axisSpacing', 'maxWallThickness', 'monsterSight',
    'stopDistanceToCaster', 'recoil', 'dash', 'dashBeyond', 'dashContact', 'legacyDashCap',
    'knockback', 'cloneBodySize', 'structureMargin', 'contactMargin', 'attackMargin',
    'homeTolerance', 'summonFollowTolerance', 'pivotThreshold', 'aiMargin', 'aiAuraMargin', 'aiPursuitMargin',
    'aiGap', 'summonOffset', 'flankOffset', 'blinkOffset', 'carryOffset', 'landingOffset',
]);
function isDistanceField(owner, path) {
    const field = path.replace(/\.\d+$/, '').split('.').pop();
    if (lengthFields.has(field) || /(?:Range|Radius|Width|Length|Distance|Reach)$/.test(field)) return true;
    if (/^formRanges\./.test(path)) return true;
    if (owner === 'skadi' && field === 'step') return true;
    if (owner === 'wang' && ['link', 'contact', 'aura', 'extraOffset', 'half'].includes(field)) return true;
    return owner === 'eyja' && field === 'offset';
}

function bindTemplate(template, record, owner) {
    assert(typeof template === 'string' && template.trim(), 'Missing description');
    assert(!/(?:\}\}|[0-9０-９])\s*(?:世界单位|码|米)|\|yards\b/.test(template), 'Use 单位 for distances');
    const plain = template.replace(/\{\{([^{}]+)\}\}/g, (match, token, offset) => {
        const parts = token.split('|');
        if (isDistanceField(owner, parts[0])) {
            const suffix = template.slice(offset + match.length);
            assert(/^单位(?!单位)/.test(suffix), 'Expected 单位 after ' + match);
        }
        for (const [i, op] of parts.entries()) {
            if (/^(if:|nonzero:|names$|multiple$)/.test(op))
                assert(i === parts.length - 1, 'Expected terminal filter ' + op);
        }
        return parts.filter(op => /^(if:|nonzero:)/.test(op)).join('');
    }).replace(/Mon3tr|M3\b/gi, '');
    assert(!/[0-9０-９]/.test(plain), 'Bind literal numbers in ' + plain);
    const m = record.mechanism;
    function resolve(ref) {
        const path = ref.slice('modules.'.length);
        lookup(record.modules, path);
        for (const [target, input] of Object.entries(m?.bind ?? {}))
            if (path === input || path.startsWith(input + '.'))
                return 'owner.' + m.table + '.' + m.part + '.' + target + path.slice(input.length);
        const [group, key, ...tail] = path.split('.');
        if (group === 'sequence' || group === 'placement') return 'entry.' + path;
        return ['entry', record.engineKeys?.[key] ?? aliases[key] ?? key, ...tail].join('.');
    }
    return template.replace(/\{\{([^{}]+)\}\}/g, (_, token) =>
        '{{' + token.replace(/\bmodules\.[\w.]+/g, resolve) + '}}');
}

function bindDescriptions(def, output, texts, context) {
    const keys = new Set(), rows = {}, globals = {};
    let needsNames = false, needsBeacon = false;
    for (const [row, record] of texts) {
        const id = row.skillId ?? row.talentId;
        keys.add(id);
        try {
            const desc = bindTemplate(record.desc, record, def.ownerId);
            const plan = rows[id] = { desc };
            if (record.maxRank) plan.rank = record.maxRank;
            if (record.descVariants) {
                assert(Array.isArray(record.descVariants) && record.descVariants.length && output.modeOverrides, 'Missing mode for variant');
                plan.variants = record.descVariants.map(({ when, desc }) => {
                    assert(/^(entry|owner)\.\w+(\.\w+)*$/.test(when), 'Invalid condition ' + when);
                    return { when, desc: bindTemplate(desc, record, def.ownerId) };
                });
            }
            for (const text of [desc, ...(plan.variants ?? []).map(v => v.desc)]) {
                needsNames ||= text.includes('|names');
                needsBeacon ||= text.includes('global.features1512.beacon.');
            }
        } catch (e) {
            throw Error(def.ownerId + '/' + id + ' ' + e.message, { cause: e });
        }
    }
    const summary = def.summary?.map(item => {
        assert(item?.skillId && Object.keys(item).length === 1 && keys.delete(item.skillId),
            'Expected one stable ID per summary row in ' + def.ownerId);
        return item.skillId;
    });
    assert(summary && !keys.size, 'Incomplete summary in ' + def.ownerId + ' ' + [...keys].join(','));
    if (needsNames) globals.names = context.names;
    if (needsBeacon) globals.features1512 = { beacon: { respawnReduction: context.features1512?.beacon?.respawnReduction } };
    const plan = { version: 1, rows, summary };
    if (needsNames || needsBeacon) plan.globals = globals;
    output.textBindings = plan;
    const selected = new Set();
    const result = SkillText.project(output, true, selected);
    if (output.modeOverrides) {
        // Native guests have no local VM. Ship the two small sets of changed
        // strings from the same renderer. Solo uses its own live projection.
        plan.windows = {};
        for (const standard of [true, false]) {
            let view = SkillText.applyLayer(result, 'local', standard, selected);
            if (!standard) view = SkillText.applyLayer(view, 'nonStandard', false, selected);
            view = SkillText.applyLayer(view, 'unity', standard, selected);
            const changed = {};
            for (const [i, id] of summary.entries())
                if (view.desc[i] !== result.desc[i]) changed[id] = view.desc[i];
            plan.windows[standard ? 'standard' : 'practice'] = changed;
        }
        for (const [id, rule] of Object.entries(rows))
            for (const variant of rule.variants ?? [])
                assert(selected.has(variant), 'Unreachable description for ' + id + ' at ' + variant.when);
    } else {
        // Non-mode rows are rendered on each compile, including a live edit.
        // No need to include their templates in a network profile.
        delete plan.rows;
        delete plan.summary;
    }
    return result;
}

// Level-one stats and per-level increments use the same units as Match.stats.
// The build also writes these bounds into the standalone LAN / Unity runtime.
const baseLimits = Object.freeze({
    hp: [1, 100000], hpPer: [0, 10000],
    mp: [0, 100000], mpPer: [0, 10000], mpRegen: [0, 1000],
    ad: [1, 10000], adPer: [0, 1000], ap: [0, 10000],
    armor: [0, 2000], armorPer: [0, 1000], mr: [0, 2000], mrPer: [0, 1000],
    as: [0.25, 2.5], asPer: [0, 0.5], speed: [1, 28], haste: [0, 500], range: [1, 40],
});
for (const pair of Object.values(baseLimits)) Object.freeze(pair);
function checkBase(input, name, partial = false) {
    assert(input && typeof input === 'object' && !Array.isArray(input), 'Invalid base ' + name);
    if (!partial) {
        // Legacy catalog metadata (Zuole is 18). Match progression uses p.level instead.
        assert(Number.isInteger(input.level) && input.level >= 1 && input.level <= 18, 'Invalid base.level in ' + name);
        for (const key of Object.keys(baseLimits)) assert(own(input, key), 'Missing base.' + key + ' in ' + name);
    }
    for (const [key, value] of Object.entries(input)) {
        if (!partial && key === 'level') continue;
        assert(own(baseLimits, key), 'Unknown base.' + key + ' in ' + name);
        const [min, max] = baseLimits[key];
        assert(number(value) && value >= min && value <= max, 'Invalid base.' + key + ' in ' + name);
    }
}
function prepareBase(def) {
    const { base, shared, ownerId: id, resourceKind } = def;
    if (id === 'chen') {
        const { naturalGain, interval } = shared.mechanics152.passive;
        assert(Number.isSafeInteger(naturalGain) && naturalGain >= 0 && interval > 1e-8, 'Invalid natural sword gain');
    }
    if (id === 'surtr') assert(Number.isFinite(shared.mechanics170.passive.emberHp) && shared.mechanics170.passive.emberHp > 0, 'Invalid ember health');
    if (id === 'swire2') assert(nonnegative(shared.mechanics158.coins.assistWindow), 'Invalid assist window');
    checkBase(base, id);
    assert(['mana', 'none', 'blood'].includes(resourceKind), 'Invalid resourceKind in ' + id);
    function checkResource(values) {
        if (resourceKind === 'none')
            assert(values.mp === 0 && values.mpPer === 0 && values.mpRegen === 0, 'No mana for ' + id);
        if (resourceKind === 'blood')
            assert(values.mpRegen === 0 && nonnegative(shared.bloodRegenRatio) && shared.bloodRegenRatio <= 1,
                'Blood uses proportional recovery for ' + id);
    }
    checkResource(base);
    for (const [mode, layer] of Object.entries(shared.modeOverrides ?? {})) {
        if (own(layer, 'base')) {
            checkBase(layer.base, id + '/' + mode, true);
            checkResource({ ...base, ...layer.base });
        }
    }
    // Keep protocol copies out of the authoring JSON. A whole-table copy
    // and a scalar binding must both originate in the canonical base block.
    for (const [target, source] of Object.entries(def.baseBindings ?? {})) {
        if (source === '*') {
            const [table] = target.split('.');
            assert(/^mechanics\w+\.base$/.test(target) && own(shared, table) && !own(shared[table], 'base'),
                'Invalid base table ' + target);
            shared[table].base = { ...base };
        } else {
            assert(own(baseLimits, source), 'Unknown base binding ' + source);
            bindShared(shared, { [target]: source }, base);
        }
    }
    if (def.forms || def.formRanges) {
        assert(def.forms && def.formRanges && Object.keys(def.forms).length === Object.keys(def.formRanges).length,
            'Form ranges must match the forms in ' + id);
        for (const form of Object.keys(def.forms)) {
            const value = def.formRanges[form];
            if (value !== 'base.range') checkBase({ range: value }, id + '/' + form, true);
        }
    }
}

function compileOperator(definition, base, ids = new Set(), context = base.textBindings?.globals ?? {}) {
    const def = structuredClone(definition);
    const id = def.ownerId;
    assert.equal(base.key, id, 'Wrong owner');
    numericTree(def, id);
    prepareBase(def);
    assert(def.skills?.length === 3 && Array.isArray(def.talents), 'Three main slots and a talent list required');
    for (const key of ['skills', 'talents', 'key', 'forms1512', 'extraSkill202', 'extraSkills', 'desc', 'base', 'range', 'resourceKind'])
        assert(!own(def.shared, key), 'Cannot replace ' + key + ' with shared fields');
    // Register rule tables first. Forms can bind into a main skill (Amiya),
    // and early slots can depend on fields supplied by later ones (Kal'tsit).
    const records = [def.skills, def.talents, def.extra ?? [], def.extra202 ? [def.extra202] : [],
        ...Object.values(def.forms ?? {})].flat();
    for (const { mechanism } of records) {
        if (!mechanism) continue;
        const { table, part, values } = mechanism;
        assert(/^mechanics\w+$/.test(table) && ['q', 'e', 'r'].includes(part), 'Invalid skill rules');
        assert(def.shared[table] && !own(def.shared[table], part), 'Duplicate rule ' + table + '.' + part);
        def.shared[table][part] = values;
    }
    for (const record of records) {
        if (record.sharedBindings == null) continue;
        try {
            bindShared(def.shared, record.sharedBindings, record.modules);
        } catch (e) {
            throw Error(id + '/' + (record.skillId ?? record.talentId) + ' ' + e.message, { cause: e });
        }
    }
    const output = { ...base, base: def.base, range: def.base.range, resourceKind: def.resourceKind };
    // Rendered data is never a second authoring source, including after a round trip.
    delete output.textBindings;
    delete output.desc;
    // A removed rules table must not silently return from a previously built file.
    for (const key of Object.keys(output))
        if (/^mechanics\w+/.test(key) || ['modeOverrides', 'basicProjectile', 'molten171'].includes(key))
            delete output[key];
    Object.assign(output, def.shared);
    if (output.basicProjectile) {
        const { minFlightTime, projectileSpeed } = output.basicProjectile;
        assert(
            nonnegative(minFlightTime) && number(projectileSpeed) && projectileSpeed > 0,
            'Invalid basic projectile ' + id
        );
    }
    if (!def.extra) delete output.extraSkills;
    if (!def.extra202) delete output.extraSkill202;
    if (!def.forms) delete output.forms1512;
    const texts = [];
    const references = [];
    function group(list, kind) {
        const keys = new Set();
        return list.map(record => {
            const {
                skillId,
                talentId,
                key,
                id: talentKey,
                name,
                desc,
                descVariants,
                modules,
                engineKeys,
                maxRank,
                mechanism,
                derive,
                sharedBindings,
                sequenceOutput,
                ...meta
            } = record;
            const uid = kind === 'talent' ? talentId : skillId;
            const legacy = kind === 'talent' ? talentKey : key;
            try {
                assert(
                    typeof uid === 'string' && /^[A-Za-z][A-Za-z0-9]+$/.test(uid) && !ids.has(uid),
                    'Invalid or duplicate ID ' + uid
                );
                ids.add(uid);
                assert(
                    typeof legacy === 'string' && legacy.trim() && !keys.has(legacy),
                    'Missing or duplicate source key ' + legacy
                );
                keys.add(legacy);
                assert(typeof desc === 'string' && desc.trim() && name, 'Missing name or description');
                for (const k of Object.keys(meta))
                    assert(metadata.has(k), 'Unexpected metadata ' + k + ' (use modules)');
                assert(Object.keys(modules).length, 'Empty modules');
                references.push(...(modules.references ?? []));
                const data = fields(record);
                const projected = kind === 'talent' ? { id: talentKey, talentId } : { key, skillId };
                for (const key of Object.keys(data))
                    assert(
                        !own(projected, key) && !own(meta, key) && !['name', 'desc'].includes(key),
                        'Shadowed ' + key
                    );
                const row = { ...projected, name, ...meta, ...data, desc };
                for (const [key, path] of Object.entries(derive ?? {})) {
                    assert(!own(row, key) && !unsafe.has(key), 'Duplicate derived ' + key);
                    if (path?.op === 'base') {
                        assert(own(baseLimits, path.from), 'Unknown base field ' + path.from);
                        row[key] = def.base[path.from];
                    } else if (path?.op === 'shared') {
                        const value = lookup(def.shared, path.from);
                        assert(number(value) || (Array.isArray(value) && value.length && value.every(number)),
                            'Invalid shared value ' + path.from);
                        row[key] = value;
                    } else row[key] = project(modules, path);
                }
                if (mechanism) {
                    const { values } = mechanism;
                    for (const [key, path] of Object.entries(mechanism.bind ?? {})) {
                        assert(!own(values, key) && !unsafe.has(key), 'Duplicate binding ' + key);
                        values[key] = lookup(modules, path);
                    }
                    for (const [key, rule] of Object.entries(mechanism.computed ?? {})) {
                        assert(!own(values, key) && !unsafe.has(key), 'Duplicate output ' + key);
                        values[key] = project(values, rule);
                    }
                    for (const [field, v] of Object.entries(values)) {
                        if (['cd', 'cooldown'].includes(field)) {
                            assert([v].flat().every(nonnegative), 'Invalid rank cooldown');
                            if (Array.isArray(v)) assert.equal(v.length, maxRank, 'Cooldown length');
                        }
                    }
                    if (mechanism.links)
                        for (const [key, path] of Object.entries(mechanism.links)) {
                            assert(!own(row, key) && !unsafe.has(key), 'Invalid field link');
                            row[key] = project(values, path);
                        }
                }
                if (kind !== 'talent') {
                    checkRankFields(record, row);
                    assert(
                        row.mana != null && row.range != null && (row.cd != null || row.cooldowns != null),
                        'Missing cost, range or cooldown'
                    );
                }
                texts.push([row, record]);
                return row;
            } catch (e) {
                throw Error(id + '/' + kind + '/' + uid + ' ' + e.message, { cause: e });
            }
        });
    }
    output.skills = group(def.skills, 'main');
    output.talents = group(def.talents, 'talent');
    if (def.extra) output.extraSkills = group(def.extra, 'extra');
    if (def.extra202) output.extraSkill202 = group([def.extra202], 'extra202')[0];
    if (def.forms) {
        output.forms1512 = {};
        for (const [name, list] of Object.entries(def.forms)) {
            const range = def.formRanges[name];
            output.forms1512[name] = { ...base.forms1512?.[name],
                range: range === 'base.range' ? def.base.range : range, skills: group(list, name) };
        }
    }
    for (const path of references) lookup(output, path);
    return bindDescriptions(def, output, texts, context);
}
compileOperator.baseLimits = baseLimits;
compileOperator.isDistanceField = isDistanceField;
module.exports = { compileOperator, modules, aliases, effectInputs, render, baseLimits, createSkillText, operatorLimits };
