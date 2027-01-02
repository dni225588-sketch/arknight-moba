'use strict';
// Run this with node --test tools/tests/ash-tide.test.cjs.
// For movement at every simulation step use node tools/tests/ash-tide/waves.cjs [solo|lanes].
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {game,battle,normal,config,resource}=require('./windows-match-fixture.cjs');
const tide='ash-tide-11',forest='sanctuary-forest-185';
const modes=[
    [forest,165.6,58,30,36,863213069],
    [tide,148,93,39,69,424336412]
];

test('the 5v5 selection and the Unity catalogue agree on both shipped maps',()=>{
    const choices=JSON.parse(game.ashCatalog(config)).maps.filter(v=>v.teamSize===5);
    assert.deepEqual(choices.map(v=>v.id).sort(),[tide,forest]);
    const roster=JSON.parse(resource('FrontEnd/Roster.json'));
    assert.deepEqual(roster.maps.filter(id=>id!==normal.map),[forest,tide]);
    assert.ok(!config.maps17['summoners-rift-14-1']);
    assert.deepEqual(config.maps17[tide],require('../../game/lan-config.json').maps17[tide]);
});

for(const launch of ['ashBeginSolo87','ashBeginRoom']){
    test(launch+' restores layout, navigation and visibility after a map change',()=>{
        for(const [id,span,walls,brushes,sight,signature] of [...modes,modes[0]]){
            const board=JSON.parse(game[launch]({...normal,map:id,hero:'chen',grandSanctuary:true})).map;
            const m=battle();
            assert.equal(board.id,id);
            assert.equal(m.c.balanceP0,true);
            assert.equal(m.nav.laneMapSignature176,signature);
            assert.equal(board.halfX,span);
            assert.equal(board.halfZ,span);
            assert.equal(board.walls23.length,walls);
            assert.equal(board.sightWalls.length,sight);
            assert.equal(board.brushes.length,brushes);
            assert.equal(m.players.length,10);
            assert.equal(new Set(m.players.map(p=>p.x+','+p.z)).size,10);
            assert.equal(m.units.filter(u=>u.kind==='tower').length,22);
            for(const p of [...m.players,...board.brushes])
                assert.ok(m.nav.walkClear24(p.x,p.z),id+' '+p.id);
        }
    });
}
