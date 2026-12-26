'use strict';
// BP consumes the standalone square icon. The full portrait remains valid for the hero banner and deployment.
module.exports = function patchTheresisSeat(runtime) {
  const seat='function seatPortraitFeedback201(key,extra){';
  const anchor='html.ui221 #select#select #selDetail #uBanner221>#uArt221[src="${DUKE_ART234.portrait}"]';
  for(const marker of [seat,anchor]) if(runtime.split(marker).length!==2) throw Error('Theresis presentation anchor changed: '+marker);
  return runtime.replace(seat,seat+`
    if(key==='theresis')return '<span class="portraitFrame19 draftPortrait149s"><span class="feedbackSeatFrame201"><img class="feedbackSeatFallback201" data-feedback-seat-hero201="theresis" src="'+esc(THERESIS_CLIENT_ASSETS.avatar)+'" alt="特雷西斯" decoding="async"></span></span>';
  `).replace(anchor,`html.ui221 #select#select #selDetail #uBanner221>#uArt221[src="\${THERESIS_CLIENT_ASSETS.portrait}"]{
    object-fit:contain!important;object-position:50% 0%!important;transform-origin:50% 0%!important;
    transform:translate(7%,4%) scale(2.5)!important}
  `+anchor);
};
