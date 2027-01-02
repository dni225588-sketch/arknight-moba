'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const test = require('node:test');
const root = path.join(__dirname, '../../unity/Assets/Resources');
const read = name => fs.readFileSync(path.join(root, name), 'utf8');

function session() {
    const engine = {exports:{}};
    const math = Object.create(Math);
    let seed = 42205;
    math.random = () => ((seed = (Math.imul(seed,1664525) + 1013904223) >>> 0) / 4294967296);
    new Function('module','Math','Date',read('Match/Core.bytes'))(
        engine, math, class extends Date { static now() { return 1797000000000; } });
    const api = new Function('module','Math',read('LocalMatch.js.txt') + `
        return {ashCatalog,ashPrimeRoom,ashBeginRoom,ashDeltaStep,ashRoomBroadcastStep,ashUnityTeamView,
            ashLocalSnapshot,ashDisconnect,ashReconnect,ashFinishReplay,ashDrainReplay,current:()=>battle};
    `)(engine,math);
    api.ashCatalog(JSON.parse(read('Match/Config.bytes')));
    return api;
}

test('lobby precomputation keeps map edges only and never reuses routes or RNG', () => {
    const options = {map:'sanctuary-forest-185',grandSanctuary:true,team:'A',hero:'ulpian',record:true};
    const warm=session(), cold=session();
    warm.ashPrimeRoom(options);
    for(const api of [warm,cold]) {
        api.ashBeginRoom(options);
        api.ashDisconnect('local');
    }
    const search=warm.current().nav.arenaSearch160;
    assert.ok(search.edge.some(v=>v>=0));
    assert.equal(search.stamp,0);
    assert.ok(search.seen.every(v=>v===0) && search.prev.every(v=>v===0));
    for(const n of [1,3,5,2,4,1])assert.equal(warm.ashRoomBroadcastStep(n),cold.ashRoomBroadcastStep(n));
    assert.equal(warm.ashFinishReplay(),cold.ashFinishReplay());
    assert.equal(warm.ashDrainReplay(),cold.ashDrainReplay());
    const different=session();
    different.ashPrimeRoom(options);
    different.ashBeginRoom({...options,map:'ash-tide-11',grandSanctuary:false});
    assert.ok(!different.current().nav.arenaSearch160);
});

test('40 Hz room reuses only final, same-step team views and keeps recording identical', () => {
    const live = session(), reference = session();
    const warm = JSON.parse(live.ashPrimeRoom({map:'sanctuary-forest-185',hero:'chen',record:true}));
    assert.equal(warm.basis,0);
    assert.equal(live.current(),null);
    for (const record of [true,false]) {
        const options = {map:'sanctuary-forest-185',team:'E',hero:'chen',record};
        for (const api of [live,reference]) api.ashBeginRoom(options);
        const m = live.current(), project = m.snapshot.bind(m), calls = [];
        m.snapshot = team => { calls.push(team); return project(team); };
        const expected = team => reference.ashLocalSnapshot(reference.current().snapshot(team),team);
        assert.equal(live.ashPrimeRoom(options),'');
        for (const count of [1,1,1,1,2,5,0,1,4]) {
            const publish = count !== 1 || Math.round(m.t*40)%2 === 1;
            calls.length = 0;
            const packet = publish ? live.ashRoomBroadcastStep(count) : live.ashDeltaStep(count);
            assert.equal(packet,reference.ashDeltaStep(count));
            if (!publish) continue;
            assert.equal(live.ashUnityTeamView('E'),expected('E'));
            assert.equal(live.ashUnityTeamView('A'),expected('A'));
            if (count <= 2) {
                assert.equal(calls.filter(t=>t==='E').length,1);
                assert.equal(calls.filter(t=>t==='A').length,1);
            }
        }
        for (const api of [live,reference]) {
            api.ashRoomBroadcastStep(4);
            api.ashDisconnect('local');
        }
        calls.length = 0;
        for (const team of ['E','A']) assert.equal(live.ashUnityTeamView(team),expected(team));
        assert.deepEqual(calls,['E','A']);
        if (record) {
            assert.equal(live.ashFinishReplay(),reference.ashFinishReplay());
            assert.equal(live.ashDrainReplay(),reference.ashDrainReplay());
        }
    }
});
