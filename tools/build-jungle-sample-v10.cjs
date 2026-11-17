'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),Module=require('node:module');
const file=path.join(__dirname,'build-jungle-sample-preview.cjs');let source=fs.readFileSync(file,'utf8');
const old='D:/CodexBuild/ark-moba-jungle-sample-preview/game',next='D:/CodexBuild/ark-moba-jungle-sample-v10/game';assert.equal(source.split(old).length,2);source=source.replace(old,next);
const m=new Module(file,module);m.filename=file;m.paths=Module._nodeModulePaths(__dirname);m._compile(source,file);
