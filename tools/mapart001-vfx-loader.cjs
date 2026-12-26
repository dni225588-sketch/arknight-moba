'use strict';
// Legacy visual-effect checks discover a direct script. Recent builds load the verified runtime through the bootstrap.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),U=require('./jian186-patch-utils.cjs');
const game=path.resolve(process.argv.find(arg=>arg.startsWith('--game=')).slice(7));
const original=U.linkedRuntime;
U.linkedRuntime=html=>{
 const links=[...html.matchAll(/<script\b[^>]*\bdata-runtime-05="assets\/([A-Za-z0-9_.-]+\.js)"[^>]*>/g)];
 if(!links.length)return original(html);
 assert.equal(links.length,1);const filename=links[0][1],data=fs.readFileSync(path.join(game,'assets',filename)),manifest=JSON.parse(fs.readFileSync(path.join(game,'assets-manifest.json')));
 assert.equal(U.sha256(data),manifest[filename].sha256);return filename;
};
