'use strict';
// Display-only; changes no brush polygon, map, visibility or collision.
const assert=require('node:assert/strict'),vm=require('node:vm');
const BEGIN='// GRASS188_BEGIN',END='// GRASS188_END',MARK='/* DENSE_GRASS199 */';
function once(s,a,b,label){assert.equal(s.split(a).length,2,'Expected unique '+label);return s.replace(a,b);}
function patchRuntime(source){
 const a=source.indexOf(BEGIN),b=source.indexOf(END,a);assert(a>=0&&b>a&&source.indexOf(BEGIN,a+1)<0,'Unique grass renderer block required');
 let block=source.slice(a,b);if(block.includes(MARK))return source;
 block=once(block,BEGIN,BEGIN+'\n'+MARK,'marker');
 block=once(block,'stepX = mobile ? 1.33 : 1.22, stepZ = mobile ? 1.24 : 1.15','stepX = mobile ? 1.16 : 1.06, stepZ = mobile ? 1.08 : .99','clump spacing');
 block=once(block,'const width = 1.95 + .66 *','const width = 2.05 + .70 *','leaf width');
 block=once(block,'(2 + cluster) * rim * 1.15 *','(2 + cluster) * rim * 1.25 *','leaf height');
 block=once(block,'heightFactor: 1.15','heightFactor: 1.25','reported leaf height');
 block=once(block,'opacity: .08, depthWrite: false','opacity: .11, depthWrite: false','functional footprint');
 const out=source.slice(0,a)+block+source.slice(b);new vm.Script(out);return out;
}
module.exports={patchRuntime,BEGIN,END,MARK};
