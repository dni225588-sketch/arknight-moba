'use strict';
const path=require('node:path'),assert=require('node:assert/strict'),snapshot=require('./restore-hex206-snapshot.cjs');
const args=process.argv.slice(2);assert(args.length<=1&&args.every(arg=>/^--port=\d+$/.test(arg)),'Use optional --port=<1024-65535>');
const port=args.length?Number(args[0].slice(7)):19029;assert(Number.isInteger(port)&&port>=1024&&port<=65535,'Invalid preview port');
console.log(JSON.stringify(snapshot.restore()));
process.argv=[process.execPath,path.join(__dirname,'start-hex006.cjs'),'--port='+port,'--source='+snapshot.SOURCE];
require('./start-hex006.cjs');
