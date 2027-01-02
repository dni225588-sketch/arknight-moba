'use strict';

// Read only. Build in memory so the audit cannot hide stale Unity resources.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '../../../../AM-Unity');
const { generate } = require(path.join(root, 'tools/build-skills.cjs'));
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const uid = row => row.skillId ?? row.talentId;
const flatten = hero => [
    ...hero.talents, ...hero.skills, ...(hero.extraSkills ?? []),
    ...(hero.extraSkill202 ? [hero.extraSkill202] : []),
    ...Object.values(hero.forms1512 ?? {}).flatMap(form => form.skills),
];
const byId = hero => new Map(flatten(hero).map(row => [uid(row), row.desc]));
function validate(hero, summary, label) {
    const rows = byId(hero);
    assert.equal(rows.size, summary.length, label + ' ID 数量不匹配');
    assert.deepEqual(hero.desc, summary.map(id => rows.get(id)), label + ' 摘要与正文不一致');
    for (const [id, value] of rows) {
        const name = label + '/' + id;
        assert.equal(typeof value, 'string', name);
        assert(value.trim() && value === value.trim(), name + ' 空白');
        assert.doesNotMatch(value, /[{}]|undefined|NaN|Infinity|[０-９]|[，。]{2}/, name + ' 未正确渲染');
        assert.doesNotMatch(value, /\d\s*(?:码|米|世界单位|单位单位)/, name + ' 距离统一用单位');
        assert.doesNotMatch(value, /普攻|平A|法强|物伤|魔法伤害|法术抗性|法术穿透|浮空|魔抗|圆心角|普通攻击距离|不可选取|击晕|晕眩|敌方英雄|友方英雄|剩余冷却时间减少|普通攻击射程提高至|第一次重施|无需消耗法力值/, name + ' 术语不统一');
    }
    return rows;
}
function check(filter) {
    const { out, index, operators } = generate();
    for (const [file, data] of out)
        assert(read(file) === data, file + ' 需要运行 node AM-Unity/tools/build-skills.cjs');
    const { SkillText } = require(path.join(root, 'game/lan-core.cjs'));
    const roster = new Map(JSON.parse(read('unity/Assets/Resources/FrontEnd/Roster.json')).heroes.map(h => [h.id, h]));
    const host = JSON.parse(out.get('game/lan-config.json')).heroes;
    const unity = JSON.parse(out.get('unity/Assets/Resources/Match/Config.bytes')).heroes;
    let modes = 0, templates = 0, references = 0;
    const result = [];
    for (const ownerId of new Set(index.map(item => item.ownerId))) {
        const items = index.filter(item => item.ownerId === ownerId);
        const def = JSON.parse(read(items[0].file));
        const summary = def.summary.map(row => row.skillId);
        const hero = host[ownerId];
        const base = validate(hero, summary, ownerId);
        assert.deepEqual(validate(unity[ownerId], summary, ownerId + '/Unity'), base, ownerId);
        const variants = {};
        if (hero.modeOverrides) {
            modes++;
            for (const standard of [true, false]) {
                const mode = standard ? 'standard' : 'practice';
                let view = SkillText.applyLayer(hero, 'local', standard);
                if (!standard) view = SkillText.applyLayer(view, 'nonStandard', false);
                view = SkillText.applyLayer(view, 'unity', standard);
                const map = validate(view, summary, ownerId + '/' + mode);
                const delta = Object.fromEntries([...map].filter(([key, text]) => base.get(key) !== text));
                assert.deepEqual(delta, unity[ownerId].textBindings.windows[mode], ownerId + '/' + mode);
                variants[mode] = delta;
            }
        }
        for (const { file, source, id, name } of items) {
            const author = source.split('.').reduce((value, field) => value[field], def);
            assert.equal(uid(author), id, file + '/' + source);
            const refs = [author, ...(author.descVariants ?? [])].flatMap(row => row.desc.match(/\{\{[^{}]+\}\}/g) ?? []);
            if (refs.length) templates++;
            references += refs.length;
            if (filter !== ownerId && filter !== id) continue;
            const label = source.startsWith('skills.') ? roster.get(ownerId)?.skills?.[source.split('.')[1]] ?? name : name;
            result.push([ownerId, id, label, file + ' -> ' + source].join('  '), base.get(id));
            if (refs.length) result.push([...new Set(refs)].join(' '));
            for (const [mode, delta] of Object.entries(variants))
                if (Object.hasOwn(delta, id)) result.push('Windows ' + mode + '\n' + delta[id]);
            result.push('');
        }
    }
    if (filter) {
        assert(result.length, '没有对应的干员或稳定 ID ' + filter);
        console.log(result.join('\n'));
    }
    return { operators, entries: index.length, templates, references, modes };
}
if (require.main === module) {
    const args = process.argv.slice(2);
    if (args.length > 1) throw Error('Usage: node check.cjs [ownerId|skillId|talentId]');
    console.log(JSON.stringify(check(args[0])));
}
module.exports = { check };
