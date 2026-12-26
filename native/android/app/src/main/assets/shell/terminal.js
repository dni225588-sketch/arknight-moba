'use strict';
(function(){
 const applyTheme=()=>window.__ARK_SHELL_THEME199?.apply();
 applyTheme();
 window.addEventListener('pageshow',applyTheme);
 window.addEventListener('storage',event=>{if(event.key===null||['ark-ui-theme23','ark-ui-theme20','ark-champion23'].includes(event.key))applyTheme();});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)applyTheme();});
 const form=document.getElementById('connectForm'),input=document.getElementById('hostAddress'),status=document.getElementById('formStatus');
 // Native validation is authoritative; this only gives immediate empty-input feedback.
 form.addEventListener('submit',function(event){event.preventDefault();const value=input.value.trim();if(!value){status.textContent='请先填写电脑房主的 IP 地址和端口。';input.focus();return;}status.textContent='';location.href='https://appassets.androidplatform.net/connect?url='+encodeURIComponent(value);});
})();
