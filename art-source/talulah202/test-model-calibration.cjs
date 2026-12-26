'use strict';
const assert=require('node:assert/strict');
const {calibrateTalulahModel202}=require('./model-calibration.js');
function slot(name,low,high){return {data:{name},bone:{},attachment:{computeWorldVertices(bone,out){out.set([0,low,1,high,1,low,0,high]);}}};}
class Skeleton {constructor(data){this.data=data;this.slots=data.slots;} setToSetupPose(){} updateWorldTransform(){}}
const spine={Skeleton,MixBlend:{setup:0},MixDirection:{mixIn:0}};
function model(){const anim={duration:1,apply(){}};return {scale:.015,bottom:1,centerX:7,data:{slots:[slot('F_Shoes_L',-2,20),slot('F_Hair_1',20,400),slot('F_Weapon',-9999,9999)],findAnimation(){return anim;}}};}
const models={talulah202:model(),talulahWalk202:model()},reference={height:400,scale:.02,expansion1517:true};
const out=calibrateTalulahModel202({spine,models,reference});
assert.equal(out.length,2);for(const m of Object.values(models)){assert(Math.abs(m.scale-8/402)<1e-10);assert.equal(m.bottom,-2);assert.equal(m.centerX,7);}
const bad={talulah202:model(),talulahWalk202:model()};bad.talulahWalk202.data.findAnimation=()=>null;
assert.throws(()=>calibrateTalulahModel202({spine,models:bad,reference}),/missing model/);assert.equal(bad.talulah202.scale,.015,'must not partially mutate');
assert.throws(()=>calibrateTalulahModel202({spine,models,reference:{height:400,scale:.02}}),/expanded Chen/);
console.log('Talulah model calibration: body/sole, exclusions, atomic failure and reference gate passed');
