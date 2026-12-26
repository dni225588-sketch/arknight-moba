'use strict';
// Reuse the original source-FX fixture without rewriting accepted Q/W/E or map
// tests. Keep the e27 screenshots/report unchanged in their historical folder.
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module');
const runtime=process.env.TALULAH_RUNTIME;if(!/^runtime-05-[0-9a-f]{20}\.js$/.test(runtime||''))throw Error('Set TALULAH_RUNTIME to the exact current runtime filename');
let source=fs.readFileSync(path.join(__dirname,'test-r-half-river-runtime.cjs'),'utf8');
source=source.replaceAll('r-half-river-runtime','r-spaced-fireballs').replace("'runtime-05-e27a98a63472c6c01513.js'",JSON.stringify(runtime)).replaceAll('columns:13','columns:7,columnSlots:13').replaceAll('c.count*13','c.count*7');
source=source.replace("for(const e of m.players)if(e.team!==u.team){e.x=0;e.z=-32;e.hp=e.maxHp=99999;e.stun=60;}","let first=true;for(const e of m.players)if(e.team!==u.team){e.x=first?0:80;e.z=first?-32:80;first=false;e.hp=e.maxHp=99999;e.stun=60;}");
const m=new Module(__filename,module);m.filename=__filename;m.paths=module.paths;m._compile(source,__filename);
