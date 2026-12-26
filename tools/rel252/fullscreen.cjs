'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
function one(s,anchor,value){
 assert.equal(s.split(anchor).length,2,anchor);
 return s.replace(anchor,()=>value);
}
// Navigation to a new top document ends fullscreen. Instead, give the browser
// a persistent game window. Binary inspection, the APK and direct asset loads
// still use the original game document. No automatic request on navigation.
function server(body) {
 const shell=fs.readFileSync(path.join(__dirname,'window.html'),'utf8');
 const anchor="if(req.method==='GET'&&['/','/moba_single.html','/启动_灰烬交汇.html'].includes(decodeURIComponent(url.pathname))){const file=path.join(dir,'moba_single.html');";
 return one(body,anchor,
  "if(req.method==='GET'&&['/','/moba_single.html','/启动_灰烬交汇.html','/play252.html'].includes(decodeURIComponent(url.pathname))){\n"+
  "  const dest=req.headers['sec-fetch-dest'];res.setHeader('Vary','Sec-Fetch-Dest, Accept');\n"+
  "  if(url.pathname!=='/play252.html' && (dest==='document'||(!dest && (req.headers.accept||'').includes('text/html')))){\n"+
  "   const shell="+JSON.stringify(shell)+";\n"+
  "   res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Content-Length':Buffer.byteLength(shell)});res.end(shell);return;\n"+
  "  }\n  const file=path.join(dir,'moba_single.html');");
}
function client(body) {
 const start=body.indexOf('let fullscreenPending8=false;'),end=body.indexOf('(function settingsStyle21()',start);
 assert(start>=0 && end>start && end-start<1500);
 const toggle='if(document.fullscreenElement)await document.exitFullscreen();else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();';
 assert.equal(body.split(toggle).length,3);
 // Use the same owner for the desktop button, keyboard shortcut and touch menu.
 // window.frameElement is null in standalone WebViews and cross-origin embeds.
 const owner="const screenDoc252=window.frameElement?.id==='game252'&&location.pathname==='/play252.html'?window.parent.document:document;\n";
 let result=body.slice(0,start)+owner+body.slice(start,end).replaceAll('document.fullscreenElement','screenDoc252.fullscreenElement').replaceAll('document.exitFullscreen','screenDoc252.exitFullscreen').replaceAll('document.documentElement.requestFullscreen','screenDoc252.documentElement.requestFullscreen')+body.slice(end);
 result=one(result,toggle,toggle.replaceAll('document.','screenDoc252.'));
 const listener='document.addEventListener("fullscreenchange",fullscreenSync8);';
 result=one(result,listener,listener+'document.addEventListener("ark-screen252",fullscreenSync8);');
 // Explicitly choosing another server must navigate the whole window.
 for(const [a,b] of [['location.assign(url);}catch(e){status.textContent=e.message;}',"screenDoc252.location.assign(url);}catch(e){status.textContent=e.message;}"],['location.href=address13(document.getElementById("hostInput13").value)','screenDoc252.location.href=address13(document.getElementById("hostInput13").value)']])result=one(result,a,b);
 return result;
}
module.exports={server,client};
