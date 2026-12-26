'use strict';
// A side-filtered keyframe also discards optional fields from the previous operator.
// Reuse the ordinary initial-frame baseline so the next patch compares like for like.
module.exports=function possessionDelta(server){
 function swap(a,b){if(server.split(a).length!==2)throw Error('Unexpected server anchor '+a);server=server.replace(a,()=>b)}
 swap('const pd=unitDelta41(prevMap?prevMap.get(u.id):null,u);',
      'const prior234=prevMap?.get(u.id);if(prior234 && prior234.hero!==u.hero)heroChanged234=true;const pd=unitDelta41(prior234,u);');
 swap('const prev=r.delta41[team];','const prev=r.delta41[team];let heroChanged234=false;');
 swap('  if(!prev){\r\n    /* 首帧','  if(!prev||heroChanged234){\r\n    /* 首帧');
 swap('return {d41:1,time:snap.time,winner:snap.winner,hex206:snap.hex206||{enabled:false},hexFields206:snap.hexFields206||[],/* HEX206_DELTA */units:snap.units.slice()', 'return {resetOperator234:heroChanged234,d41:1,time:snap.time,winner:snap.winner,hex206:snap.hex206||{enabled:false},hexFields206:snap.hexFields206||[],/* HEX206_DELTA */units:snap.units.slice()');
 swap('snapshot:firstDelta?snap:delta,delta:!firstDelta','snapshot:(firstDelta||delta.resetOperator234)?snap:delta,delta:!(firstDelta||delta.resetOperator234)');
 return server;
};
