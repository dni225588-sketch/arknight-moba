'use strict';
// Local-only preview, reusing the existing resource set and unchanged gameplay.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),Module=require('node:module');
const file=path.join(__dirname,'preview-edge202.cjs');let s=fs.readFileSync(file,'utf8');
const before='../art-source/sample202/edge-two-wall-experiment.cjs',after='../art-source/sample202/edge-jungle-plan-experiment.cjs';
assert.equal(s.split(before).length,2);s=s.replace(before,after).replace('局部墙脚斜边实验：仅本机；视觉边界与碰撞有少量偏差。','野区墙脚实验：仅本机；部分墙保留原状，视觉边界与真实碰撞有偏差。');
const m=new Module(file,module);m.filename=file;m.paths=Module._nodeModulePaths(__dirname);m._compile(s,file);
