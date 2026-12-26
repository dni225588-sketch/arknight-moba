'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=__dirname;
function repository(){let current=root;for(;;){if(fs.existsSync(path.join(current,'package.json'))&&fs.existsSync(path.join(current,'game')))return current;const parent=path.dirname(current);if(parent===current)break;current=parent;}return path.basename(path.dirname(root))==='native'?path.resolve(root,'../..'):path.resolve(root,'..');}
const repositoryRoot=repository();
function option(name,fallback){const prefix='--'+name+'=';const i=process.argv.findIndex(v=>v==='--'+name);return process.argv.find(v=>v.startsWith(prefix))?.slice(prefix.length)??(i>=0?process.argv[i+1]:fallback);}
function physical(value){let current=path.resolve(value);const suffix=[];while(!fs.existsSync(current)){suffix.unshift(path.basename(current));const parent=path.dirname(current);if(parent===current)break;current=parent;}return path.join(fs.realpathSync.native(current),...suffix);}
function inside(parent,child){let p=physical(parent),c=physical(child);if(process.platform==='win32'){p=p.toLowerCase();c=c.toLowerCase();}return c===p||c.startsWith(p+path.sep);}
function outputPath(value,game){const output=path.resolve(value||path.join(repositoryRoot,'dist/android'));assert(output!==path.parse(output).root,'Output may not be a filesystem root');for(const input of [root,game].filter(Boolean)){assert(!inside(input,output)&&!inside(output,input),'Output must be separate from Android and game source trees');}return output;}
function regular(file){assert(fs.lstatSync(file).isFile()&&!fs.lstatSync(file).isSymbolicLink(),'Regular file required: '+file);return file;}
module.exports={root,repositoryRoot,option,inside,outputPath,regular};
