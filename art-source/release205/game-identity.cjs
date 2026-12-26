'use strict';
const assert=require('node:assert/strict');
function replace(s,a,b,n,label){assert.equal(s.split(a).length-1,n,label);return s.split(a).join(b);}
function runtime(s,oldCap,newCap,reverse=false){
 const pairs=[['ark-moba-release-204','ark-moba-release-205',4],["c.version='2.0.4'","c.version='2.0.5'",1],[oldCap,newCap,5]];
 for(const[a,b,n]of reverse?pairs.slice().reverse():pairs)s=replace(s,reverse?b:a,reverse?a:b,n,'205 runtime identity');return s;
}
function server(s,oldCap,newCap,reverse=false){for(const[a,b,n]of [['ark-moba-release-204','ark-moba-release-205',1],[oldCap,newCap,1]])s=replace(s,reverse?b:a,reverse?a:b,n,'205 server identity');return s;}
function html(s){
 s=replace(s,'<title>表情功能预览 · 未正式发布</title>','<title>灰烬交汇 · 2.0.5</title>',1,'205 title');
 s=replace(s,'2.0.4','2.0.5',2,'205 HTML identity');
 const badge=/<span id="emote001Preview"[^>]*>[^<]*<\/span>/g;
 assert.equal((s.match(badge)||[]).length,1,'205 preview badge');return s.replace(badge,'');
}
module.exports={runtime,server,html};
