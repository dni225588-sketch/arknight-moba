'use strict';
// Writes only authored 185 layout outputs; integration into game is root-owned.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const layout=require('../art-source/verdant185/layout.cjs');
const dir=path.resolve(__dirname,'../art-source/verdant185');
const map=layout.build();
assert.equal(map.halfX,147.2);assert.equal(map.halfZ,147.2);
fs.writeFileSync(path.join(dir,'forest-map185.json'),JSON.stringify(map)+'\n');
fs.writeFileSync(path.join(dir,'layout-meta185.json'),JSON.stringify(map.layout185,null,2)+'\n');
console.log(JSON.stringify({map:path.join(dir,'forest-map185.json'),id:map.id,half:map.halfX,metadata:map.layout185},null,2));
