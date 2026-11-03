'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const {root,option}=require('./paths.cjs');
const sha=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
function walk(dir){return fs.readdirSync(path.join(root,dir),{withFileTypes:true}).flatMap(e=>{assert(!e.isSymbolicLink(),'Source links are not accepted');return e.isDirectory()?walk(dir+'/'+e.name):[dir+'/'+e.name];});}
function inspect(){const names=[...walk('app/src/main'),...walk('tests'),...fs.readdirSync(root).filter(n=>/\.(?:cjs|ps1|py|md)$/.test(n)),'.gitignore','.gitattributes'].sort();assert(!names.some(n=>n.startsWith('app/src/main/assets/game/')),'Generated game assets do not belong in Android source');return{version:1,files:Object.fromEntries(names.map(n=>[n,{bytes:fs.statSync(path.join(root,n)).size,sha256:sha(path.join(root,n))}]))};}
if(require.main===module){const data=inspect(),out=option('output');if(out){const file=path.resolve(out);assert(!fs.existsSync(file),'Fresh source report required');fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,JSON.stringify(data,null,2)+'\n');}console.log(JSON.stringify({passed:true,sourceFiles:Object.keys(data.files).length,...(out?{output:path.resolve(out)}:{})}));}
module.exports={inspect};
