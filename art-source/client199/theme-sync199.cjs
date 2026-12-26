'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm');
const BEGIN='/* THEME_SYNC199_BEGIN */',END='/* THEME_SYNC199_END */';

// Palette sources: moba_single.html PRTS 12 (199, 206, 299–306, 382),
// industrial20 (726, 729, 797–834, 893), champion23 (1063, 1079–1088).
// Only the cloud surfaces and the new online mode/address controls are styled.
// Existing player-room, draft and battle layouts retain their own theme rules.
const CSS=String.raw`
html.prts12{
 --online199-bg:linear-gradient(118deg,transparent 0 68%,#bfc5c560 68% 82%,transparent 82%),linear-gradient(0deg,#cdd2d2,#e8eae8);
 --online199-ink:#202426;--online199-muted:#5e6869;--online199-line:#a3afae;--online199-rule:#3a4243;
 --online199-card:#f1f3ef;--online199-card-alt:#e4e6e5;--online199-field:#dfe4e1;--online199-field-ink:#20292c;
 --online199-button:#333c3e;--online199-button-ink:#edf1eb;--online199-button-line:#505d5f;--online199-hover:#4d5b5d;
 --online199-accent:#efc63e;--online199-accent-ink:#252c2e;--online199-header:transparent;--online199-header-ink:#262d2f;
 --online199-header-muted:#5e6869;--online199-header-accent:#5e6869;--online199-shadow:0 18px 80px #00101833;
 --online199-watch:#222a2dee;--online199-watch-ink:#edf1eb;--online199-watch-muted:#b2b6b8;--online199-watch-line:#7b8988;--online199-watch-accent:#efca49;
 --online199-ready:#356a53;--online199-error:#a33d32;
}
html.prts12.industrial20{
 --online199-bg:linear-gradient(126deg,transparent 0 91%,#f3ed00 91% 94%,#252629 94% 96%,transparent 96%),linear-gradient(112deg,#f5f5f3,#dcdfdf);
 --online199-ink:#202124;--online199-muted:#61656c;--online199-line:#bdc0c4;--online199-rule:#252629;
 --online199-card:#f4f4f1;--online199-card-alt:#e4e5e4;--online199-field:#eef0ec;--online199-field-ink:#282c33;
 --online199-button:#454953;--online199-button-ink:#f2f3eb;--online199-button-line:#727783;--online199-hover:#5a606d;
 --online199-accent:#f2ed00;--online199-accent-ink:#22252b;
 --online199-header:linear-gradient(90deg,#242528 0 42%,#24252800 78%),var(--industrial-art20) right 54%/auto 370% no-repeat,#eeefeb;
 --online199-header-ink:#f2f3ef;--online199-header-muted:#bec1c9;--online199-header-accent:#f2ed00;--online199-shadow:5px 5px 0 #c5c7c9,0 18px 80px #00101833;
 --online199-watch:#22252af5;--online199-watch-ink:#e2e7ec;--online199-watch-muted:#a7a9ae;--online199-watch-line:#9098a7;--online199-watch-accent:#f2ed00;
}
html.prts12.champion23{
 --online199-bg:#e7ede6;--online199-ink:#20363a;--online199-muted:#526b63;--online199-line:#879f95;--online199-rule:#7faaa0;
 --online199-card:#f0f2ea;--online199-card-alt:#d7e2d9;--online199-field:#e8eee5;--online199-field-ink:#29423f;
 --online199-button:#25373a;--online199-button-ink:#eef4e8;--online199-button-line:#758f87;--online199-hover:#3b5754;
 --online199-accent:#d62b51;--online199-accent-ink:#ffffff;--online199-header:#243639;--online199-header-ink:#eff2eb;
 --online199-header-muted:#c0d4cb;--online199-header-accent:#45bcb2;--online199-shadow:4px 4px 0 #68857933,0 18px 80px #00101833;
 --online199-watch:#e1e9e1f2;--online199-watch-ink:#223a3b;--online199-watch-muted:#486b63;--online199-watch-line:#7e9993;--online199-watch-accent:#36b8ad;
}
/* Override legacy palette isolation without altering its responsive geometry. */
html.prts12 body #lanPanel#lanPanel.cloudLobby199{
 --cloud-ink:var(--online199-ink);--cloud-muted:var(--online199-muted);--cloud-line:var(--online199-line);--cloud-gold:var(--online199-accent);
 background:var(--online199-bg)!important;color:var(--online199-ink)!important;border-color:var(--online199-line)!important;border-top-color:var(--online199-accent)!important;box-shadow:var(--online199-shadow)!important;
}
html.prts12 body #lanPanel#lanPanel.cloudLobby199 .roomHeader{background:var(--online199-header)!important;color:var(--online199-header-ink)!important;border-bottom-color:var(--online199-rule)!important}
html.prts12 body #lanPanel#lanPanel.cloudLobby199 .roomHeader h1{color:var(--online199-header-ink)!important}
html.prts12 body #lanPanel#lanPanel.cloudLobby199 .roomHeader small{color:var(--online199-header-accent)!important}
html.prts12 body #lanPanel#lanPanel.cloudLobby199 .roomHeader p{color:var(--online199-header-muted)!important}
html.prts12 body #lanPanel#lanPanel.cloudLobby199 .roomMode{background:var(--online199-button)!important;color:var(--online199-button-ink)!important;border-color:var(--online199-button-line)!important}
html.prts12 body #lanPanel#lanPanel.cloudLobby199 #lanClose{background:var(--online199-button)!important;color:var(--online199-button-ink)!important;border-color:var(--online199-button-line)!important}
html.prts12 body #lanPanel#lanPanel.cloudLobby199 .cloudLayout199{color:var(--online199-ink)!important}
html.prts12 body #lanPanel#lanPanel.cloudLobby199 .cloudLayout199 :is(h2,h3,strong){color:var(--online199-ink)!important}
html.prts12 body #lanPanel#lanPanel.cloudLobby199 .cloudDirectory199>header{background:none!important;border-bottom-color:var(--online199-rule)!important}
html.prts12 body #lanPanel#lanPanel.cloudLobby199 :is(.cloudForm199,.cloudSummary199,.cloudJoin199,#onlineAdvanced199){border-color:var(--online199-line)!important}
html.prts12 body #lanPanel#lanPanel.cloudLobby199 .cloudLayout199 :is(input,select){background:var(--online199-field)!important;color:var(--online199-field-ink)!important;border-color:var(--online199-line)!important;border-radius:0!important}
html.prts12 body #lanPanel#lanPanel.cloudLobby199 .cloudLayout199 input::placeholder{color:var(--online199-muted)!important;opacity:.8}
html.prts12 body #lanPanel#lanPanel.cloudLobby199 .cloudLayout199 :is(input,select):focus{outline-color:var(--online199-accent)!important}
html.prts12 body #lanPanel#lanPanel.cloudLobby199 .cloudLayout199 button{background:var(--online199-button)!important;color:var(--online199-button-ink)!important;border-color:var(--online199-button-line)!important;border-radius:0!important}
html.prts12 body #lanPanel#lanPanel.cloudLobby199 .cloudLayout199 button:hover:not(:disabled){background:var(--online199-hover)!important}
html.prts12 body #lanPanel#lanPanel.cloudLobby199 .cloudLayout199 button.primary{background:var(--online199-accent)!important;color:var(--online199-accent-ink)!important;border-color:var(--online199-rule)!important}
html.prts12 body #lanPanel#lanPanel.cloudLobby199 .cloudLayout199 :is(label,.roomNote),
html.prts12 body #lanPanel#lanPanel.cloudLobby199 :is(.cloudDirectory199>header p,.cloudNote199,.cloudRoomMeta199,.cloudSummary199,.cloudEndpointCaption199,.cloudFooter199,.cloudEmpty199){color:var(--online199-muted)!important}
html.prts12 body #lanPanel#lanPanel.cloudLobby199 :is(.cloudEyebrow199,.cloudSummary199 b,.cloudRoomMeta199 .phase199){color:var(--online199-ink)!important}
html.prts12 body #lanPanel#lanPanel.cloudLobby199 .cloudLayout199 .cloudRoom199{background:linear-gradient(110deg,var(--online199-card),var(--online199-card-alt))!important;border-color:var(--online199-line)!important;border-left-color:var(--online199-rule)!important}
html.prts12 body #lanPanel#lanPanel.cloudLobby199 .cloudLayout199 .cloudRoom199[data-phase=playing]{border-left-color:var(--online199-accent)!important}
html.prts12 body #lanPanel#lanPanel.cloudLobby199 :is(.cloudRoom199 h3 small,.cloudEmpty199 strong){color:var(--online199-ink)!important}
html.prts12 body #lanPanel#lanPanel.cloudLobby199 .cloudEmpty199{background:var(--online199-card)!important;border-color:var(--online199-line)!important}
html.prts12 body #lanPanel#lanPanel.cloudLobby199 #lanStatus{color:var(--online199-ink)!important;border-top-color:var(--online199-rule)!important}
html.prts12 body #lanPanel#lanPanel.cloudLobby199 .cloudNetwork199{color:var(--online199-ready)!important}
html.prts12 body #lanPanel#lanPanel.cloudLobby199 .cloudNetwork199[data-state=error]{color:var(--online199-error)!important}
html.prts12 body #lanPanel#lanPanel.cloudLobby199 .roomCheck8 input{accent-color:var(--online199-accent)!important}
/* The same controls also appear in the existing player room. Do not skin it. */
html.prts12 body #lanPanel#lanPanel #onlineModes199 button{background:var(--online199-button)!important;color:var(--online199-button-ink)!important;border-color:var(--online199-button-line)!important;border-radius:0!important}
html.prts12 body #lanPanel#lanPanel #onlineModes199 button:hover:not(:disabled){background:var(--online199-hover)!important}
html.prts12 body #lanPanel#lanPanel #onlineModes199 button[aria-pressed=true],
html.prts12 body #lanPanel#lanPanel #onlineModes199 button[aria-pressed=true]:hover{background:var(--online199-accent)!important;color:var(--online199-accent-ink)!important;border-color:var(--online199-rule)!important;box-shadow:inset 0 -2px var(--online199-rule)!important}
html.prts12 body #lanPanel#lanPanel :is(#onlineModes199 small,#onlineAdvanced199,#onlineAdvanced199 summary){color:var(--online199-muted)!important;border-color:var(--online199-line)!important}
/* Spectator chrome follows the battle HUD palette, not the menu paper. */
html.prts12 body #watchBar199#watchBar199{background:var(--online199-watch)!important;color:var(--online199-watch-ink)!important;border-color:var(--online199-watch-line)!important;box-shadow:0 4px 25px #07111733!important}
html.prts12 body #watchBar199#watchBar199 :is(small,label,#watchStatus199){color:var(--online199-watch-muted)!important}
html.prts12 body #watchBar199#watchBar199 .watchBadge199{color:var(--online199-watch-accent)!important;border-color:var(--online199-watch-line)!important}
html.prts12 body #watchBar199#watchBar199 select{background:var(--online199-watch)!important;color:var(--online199-watch-ink)!important;border-color:var(--online199-watch-line)!important;border-radius:0!important}
html.prts12 body #watchBar199#watchBar199 button{background:var(--online199-button)!important;color:var(--online199-button-ink)!important;border-color:var(--online199-button-line)!important;border-radius:0!important}
html.prts12 body #watchBar199#watchBar199 button:hover{background:var(--online199-hover)!important}
`;

function install(css){
 'use strict';
 if(document.getElementById('themeSyncStyle199'))return;
 const style=document.createElement('style');style.id='themeSyncStyle199';style.textContent=css;document.head.appendChild(style);
}
const block=()=>BEGIN+'\n('+install.toString()+')('+JSON.stringify(CSS)+');\n'+END+'\n';
function one(source,from,to){const i=source.indexOf(from);assert(i>=0&&source.indexOf(from,i+from.length)<0,'Unique theme-sync199 anchor');return source.slice(0,i)+to+source.slice(i+from.length);}
function stripRuntime(source){return source.includes(BEGIN)?one(source,block(),''):source;}
function patchRuntime(source){if(source.includes(BEGIN)){assert.equal(patchRuntime(stripRuntime(source)),source);return source;}const next=one(source,'window.__EXPANSION.ready=true;',block()+'window.__EXPANSION.ready=true;');new vm.Script(next);return next;}
module.exports={BEGIN,END,CSS,install,patchRuntime,stripRuntime,apply:patchRuntime,strip:stripRuntime};
