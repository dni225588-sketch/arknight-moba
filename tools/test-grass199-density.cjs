'use strict';
// Reuse the 188 geometry/lifetime tests, while applying the 199 density change
// in memory and checking its new budgets. Never mutate the tested game.
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),file=path.join(__dirname,'test-grass188.cjs');
let s=fs.readFileSync(file,'utf8');
function replace(a,b){assert.equal(s.split(a).length,2,'Missing unique geometry test boundary: '+a);s=s.replace(a,b);}
replace("const root = path.resolve(__dirname, '..'), source = fs.readFileSync(path.join(root, 'art-source/city187/grass188.js'), 'utf8');", "const root = path.resolve(__dirname, '..'), source = require('../art-source/network199/grass-density.cjs').patchRuntime(fs.readFileSync(path.join(root, 'art-source/city187/grass188.js'), 'utf8')); ");
replace('html.match(/src="(assets\\/runtime-05-[^"]+)"/)[1]', 'html.match(/(?:src|data-runtime-05)="(assets\\/runtime-05-[^"]+)"/)[1]');
replace('assert.equal(profiles.pc.clumps, 808);', 'assert(profiles.pc.clumps > 808 && profiles.pc.clumps < 1500);');
replace('PC density rises 40–60% relative to the real 178 baseline','PC density is bounded and exceeds the current 188 profile');
replace('profiles.pc.densityGain >= .40 && profiles.pc.densityGain <= .60','profiles.pc.densityGain >= .60 && profiles.pc.densityGain <= 1.60');
replace('spot.cards[0].height / old - 1.15','spot.cards[0].height / old - 1.25');
replace('height is exactly 15% above corresponding original 178 formula','height is exactly 25% above corresponding original 178 formula');
replace('assert.equal(profiles.mobile.clumps, 702);', 'assert(profiles.mobile.clumps > 702 && profiles.mobile.clumps < 1300);');
replace('mobile density rises 20–35% with the same four triangles per clump','mobile density is bounded and exceeds the current 188 profile');
replace('profiles.mobile.densityGain >= .20 && profiles.mobile.densityGain <= .35','profiles.mobile.densityGain >= .35 && profiles.mobile.densityGain <= 1.35');
replace('assert.equal(profiles.mobile.triangles, 2808);','assert.equal(profiles.mobile.triangles, profiles.mobile.clumps * 4);');
replace("'reports/sanctuary/grass188-cpu.json'","'reports/sanctuary/grass199-density-cpu.json'");
replace("source: 'art-source/city187/grass188.js'", "source: 'art-source/city187/grass188.js + network199/grass-density.cjs'");
const m=new Module(path.join(__dirname,'grass199-geometry-fixture.cjs'),module);m.filename=path.join(__dirname,'grass199-geometry-fixture.cjs');m.paths=module.paths;m._compile(s,m.filename);
