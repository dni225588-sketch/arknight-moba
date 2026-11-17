'use strict';
// Run on the staged server release before and after the transaction.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const game=path.resolve(process.argv[2]),inventory=JSON.parse(fs.readFileSync(process.argv[3]));
assert(game.startsWith('/root/ark-release201-')||game==='/opt/ark-moba/releases/2.0.1');assert.equal(inventory.version,'2.0.1');assert.equal(Object.keys(inventory.files).length,3580);
for(const[n,m]of Object.entries(inventory.files)){assert(!path.isAbsolute(n)&&!n.split('/').includes('..'));const file=path.join(game,n);assert(fs.lstatSync(file).isFile()&&!fs.lstatSync(file).isSymbolicLink());const b=fs.readFileSync(file);assert.equal(b.length,m.bytes,n);assert.equal(crypto.createHash('sha256').update(b).digest('hex'),m.sha256,n);}
const count=fs.readdirSync(path.join(game,'assets')).length;assert.equal(count,3572);const config=JSON.parse(fs.readFileSync(path.join(game,'lan-config.json')));assert.equal(config.version,'2.0.1');assert.equal(config.build,'ark-moba-release-201');
console.log(JSON.stringify({passed:true,game,version:config.version,files:3580,assets:count,runtimeSHA256:inventory.runtimeSHA256}));
