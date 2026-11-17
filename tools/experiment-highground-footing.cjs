'use strict';
// Local visual hypothesis: re-use existing inset upper contour for the visible
// lower seal wall. Collision remains original: NOT a delivery candidate.
const assert=require('node:assert/strict');
function patchRuntime(source){source=require('../art-source/sample202/edge-aligned-jungle-experiment.cjs').patchRuntime(source);for(const [a,b] of [["sanctuaryStoneBand183(pedestal, f.points, f.points, .015, .025, '#e8edf1');","sanctuaryStoneBand183(pedestal, top, top, .015, .025, '#e8edf1');"],["sanctuaryStoneBand183(pedestal, f.points, top, .025, .105, '#edf1f4');","sanctuaryStoneBand183(pedestal, top, top, .025, .105, '#edf1f4');"],["sanctuaryStoneBand183(pedestal, f.points, f.points, .015, .22, '#aab8c4');","sanctuaryStoneBand183(pedestal, top, top, .015, .22, '#aab8c4');"],["sanctuaryStoneBand183(pedestal, f.points, top, .22, .34, '#d2dce5');","sanctuaryStoneBand183(pedestal, top, top, .22, .34, '#d2dce5');"]]){assert.equal(source.split(a).length,2,'missing seal footing anchor');source=source.replace(a,b)}return source}
module.exports={patchRuntime};
