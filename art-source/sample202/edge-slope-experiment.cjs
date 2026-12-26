'use strict';
// Isolated diagnostic only. This intentionally changes the footing side for one
// wall while retaining the gameplay polygon. Do not install without validating
// the newly exposed blocked wedges and top-face overhang.
const assert=require('node:assert/strict'),vm=require('node:vm');
const BEGIN='// CHURCH186_WALLS_BEGIN',END='// CHURCH186_WALLS_END',MARK='/* EDGE_SLOPE_EXPERIMENT */';
const before='    sides(ps, .035, foundation);';
const after=`    ${MARK}
    const smoothFooting = w.id === 'sr-wall-035' ? churchBoundary186(ps, ps) : ps;
    if (w.id === 'sr-wall-035') {
      const maximumInset = Math.max(...ps.map(p => Math.min(...smoothFooting.map((a,i) => Arena160.segment(p,a,smoothFooting[(i+1)%smoothFooting.length])))));
      report.edgeSlopeExperiment = { wallId: w.id, original: ps.length, smooth: smoothFooting.length, maximumInset, collisionChanged: false, topStillExact: false, previewOnly: true };
    }
    sides(smoothFooting, .035, foundation);`;
function patchRuntime(source){const a=source.indexOf(BEGIN),b=source.indexOf(END,a);assert(a>=0&&b>a&&source.indexOf(BEGIN,a+1)<0);let block=source.slice(a,b);if(block.includes(MARK))return source;assert.equal(block.split(before).length,2,'unexpected footing boundary');block=block.replace(before,after);const tile='    for (const cell of forestCells185(ps, 2.4, 2.4, seed)) {';assert.equal(block.split(tile).length,2);block=block.replace(tile,'    for (const cell of forestCells185(smoothFooting, 2.4, 2.4, seed)) {');const out=source.slice(0,a)+block+source.slice(b);new vm.Script(out);return out;}
module.exports={patchRuntime,BEGIN,END,MARK};
