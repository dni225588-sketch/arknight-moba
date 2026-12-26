'use strict';
// Diagnostic composition on v12 architecture and river; no on-disk game edit.
const fs=require('node:fs'),river=require('../network199/river-sample.cjs'),architecture=require('./architectural-node-experiment.cjs'),stone=require('./stone-texture-v12-probe.cjs');
function patchRuntime(s){const data='data:image/png;base64,'+fs.readFileSync('D:/CodexBuild/ark-moba-sync197/art-source/sample202/limestone-ivory-ai-v1.png').toString('base64');return stone.patchRuntime(architecture.patchRuntime(river.patchRuntime(s)),data);}
module.exports={patchRuntime};
