'use strict';
const assert=require('node:assert/strict');
function replace(s,a,b,n,label){assert.equal(s.split(a).length-1,n,label);return s.split(a).join(b);}
function runtime(s,oldCap,newCap,reverse=false){
 const pairs=[['ark-moba-release-203','ark-moba-release-204',4],['c.version=\'2.0.3\'','c.version=\'2.0.4\'',1],[oldCap,newCap,5]];
 for(const[a,b,n]of reverse?pairs.slice().reverse():pairs)s=replace(s,reverse?b:a,reverse?a:b,n,'runtime identity');return s;
}
function server(s,oldCap,newCap,reverse=false){for(const[a,b,n]of [['ark-moba-release-203','ark-moba-release-204',1],[oldCap,newCap,1]])s=replace(s,reverse?b:a,reverse?a:b,n,'server identity');return s;}
function html(s){
 s=replace(s,'<title>性能审核预览 · 灰烬交汇 / performance205</title>','<title>灰烬交汇 · 2.0.4</title>',1,'release title');
 s=replace(s,'2.0.3','2.0.4',2,'HTML version');
 assert.equal((s.match(/<span id="performancePreview205"[^>]*>[^<]*<\/span>/g)||[]).length,1);s=s.replace(/<span id="performancePreview205"[^>]*>[^<]*<\/span>/,'');
 assert.equal((s.match(/<meta name="ark-preview-[^"]+"[^>]*>/g)||[]).length,2);s=s.replace(/<meta name="ark-preview-[^"]+"[^>]*>/g,'');
 return s;
}
module.exports={runtime,server,html};
