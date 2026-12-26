'use strict';
const assert=require('node:assert/strict'),crypto=require('node:crypto');

function mapArt001SharedDelta(groups, state, team, snapshot) {
  let group=groups.get(team);
  if(!group)groups.set(team,group={byPrevious:new Map(),next:[]});
  const previous=state.delta41?.[team];
  let record=group.byPrevious.get(previous);
  if(!record) {
    const delta=buildDelta41(state,team,snapshot),next=state.delta41[team];
    const equivalent=group.next.find(row=>row.rosterJson===next.rosterJson && row.visionJson===next.visionJson);
    if(!equivalent)group.next.push(next);
    record={delta,baseline:equivalent||next};group.byPrevious.set(previous,record);
  }
  (state.delta41||(state.delta41={}))[team]=record.baseline;
  return record.delta;
}

function rewrite(text, undo){
  const start=text.indexOf('function buildDelta41('),end=text.indexOf('/* MOVE_ORDER_SERVER199_BEGIN */',start);
  assert(start>=0&&end>start);
  assert.equal(crypto.createHash('sha256').update(text.slice(start,end).replace(/\r\n/g,'\n')).digest('hex'),'97cc06a77efa939dbb75ae103ed3e781049404ddd4c078030c0203641f145925','Re-audit the snapshot-derived baseline before grouping');
  const header='function broadcast(r){lobby199.capture(r);const room=publicRoom(r),roomJson199=JSON.stringify(room),snaps={};',delta='delta=buildDelta41(p.delta147,p.team,snap);';
  const pairs=[[header,mapArt001SharedDelta.toString()+'\n'+header+'const deltaGroups001=new Map();'],[delta,'delta=mapArt001SharedDelta(deltaGroups001,p.delta147,p.team,snap);']];
  if(undo)pairs.reverse();
  for(const pair of pairs){const [before,after]=undo?pair.reverse():pair;assert.equal(text.split(before).length,2,'Unique broadcast contract required');text=text.replace(before,()=>after)}
  return text;
}
module.exports={transform:text=>rewrite(text,false),strip:text=>rewrite(text,true)};
