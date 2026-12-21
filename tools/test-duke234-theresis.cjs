'use strict';
// Reuse THER-233 assertions verbatim. Select an explicit preview instead of
// interpreting b4 as the old reproduction fixture. Isolate all report writes.
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),assert=require('node:assert/strict');
const tag=process.argv[2];assert(/^b[1-9]\d*$/.test(tag));
const input=fs.readFileSync(path.join(__dirname,'test-ther233-core.cjs'),'utf8');
function once(s,from,to){assert.equal(s.split(from).length,2,from);return s.replace(from,to);}
let code=once(input,"assert(/^(b4|m[1-9]\\d*)$/.test(tag), 'Expected b4 or m<number>');","assert(/^b[1-9]\\d*$/.test(tag));");
code=once(code,"const baseline = tag === 'b4';","const baseline = false;");
code=once(code,"baseline ? 'aim229' : 'ther233'","'duke234'");
code=once(code,"'reports','ther233','core-'","'reports','duke234','theresis-'");
const test=new Module(__filename);test.filename=__filename;test.paths=module.paths;test._compile(code,__filename);
