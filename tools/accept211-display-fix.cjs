'use strict';
// BOSS-234-23. Only touch the two trial opponents in short landscape waiting rooms.
// The desktop seats have room for a full-size image above the name and are left intact.
const assert=require('node:assert/strict');
const seat='html.mobile149o.mobile152 #lanPanel .roomSeat:has(img:is([data-portrait19="duke234"],[data-portrait19="theresis"]))';
const css=`@media (orientation:landscape) and (max-height:540px){
 html.mobile149o.mobile152 #lanPanel .roomFormation:has(img:is([data-portrait19="duke234"],[data-portrait19="theresis"])) {
  grid-template-rows:minmax(85px,1fr) 18px minmax(85px,1fr)!important
 }
 ${seat} {
  grid-template-columns:min(42%,54px) minmax(0,1fr)!important;
  grid-template-rows:minmax(0,1fr) 13px!important;gap:0!important
 }
 ${seat} .seatArt {grid-column:1;grid-row:1/-1;align-self:stretch}
 ${seat} .seatCaption {grid-column:2;grid-row:1;align-self:stretch;display:flex;flex-flow:column;justify-content:center;overflow:hidden}
 ${seat} .seatCaption strong {margin:0!important}
 ${seat} .seatCaption span {display:block!important}
 ${seat} .seatState {
  grid-column:2;grid-row:2;align-self:stretch;position:static!important;inset:auto!important;
  display:block;width:auto!important;min-height:0!important;margin:0!important;line-height:12px!important
 }
 ${seat} :is(.hostBadge,.seatIndex) {font-size:7px!important;line-height:9px!important;padding:0 2px!important}
}
@media (orientation:landscape) and (max-height:540px) and (max-width:760px) {
 ${seat} :is(.seatCaption strong,.seatCaption span,.seatState) {
  font-size:9px!important;line-height:12px!important;padding:0!important
 }
 ${seat} .seatState {font-size:8px!important;letter-spacing:-.4px!important}
 ${seat} .seatIndex {white-space:nowrap!important;line-height:7px!important}
}`;
const anchor="style.id='skadi210-mobile-lobby';";
const finish='document.head.appendChild(style);';
function patchLobby(runtime){
 const offset=runtime.indexOf(anchor),end=runtime.indexOf(finish,offset);
 assert(offset>0&&end>offset&&offset===runtime.lastIndexOf(anchor)&&!runtime.includes('/* BOSS234_LOBBY */'),'Unexpected compact waiting room style anchor');
 const patch='/* BOSS234_LOBBY */style.textContent+="\\n"+'+JSON.stringify(css)+';\n';
 return runtime.slice(0,end)+patch+runtime.slice(end);
}
module.exports={css,patchLobby};

