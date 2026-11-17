'use strict';
const fs=require('fs'),path=require('path');
const here=__dirname,base=path.resolve(here,'..'),src=JSON.parse(fs.readFileSync(path.join(here,'source-manifest.json'))),inspection=JSON.parse(fs.readFileSync(path.join(here,'inspection.json')));
const url=e=>'assets/'+e.file, model=k=>Object.fromEntries(['skel','atlas','png'].map(n=>[n,url(src.models[k][n])]));
const doctor=inspection.models.battle.bounds.Idle,pet=inspection.models.petBattle.bounds.Idle,walk=inspection.models.walk.bounds.Move;
const meta={hero:'kaltsit',operatorKey:'char_003_kalts',petKey:'token_10002_kalts_mon3tr',modelKeys:{battle:'kaltsit201',battleBack:'kaltsitBack201',walk:'kaltsitWalk201',petBattle:'kaltsitMon3tr201',petWalk:'kaltsitMon3tr201'},
 models:{battle:model('battle'),battleBack:model('battleBack'),walk:model('walk'),petBattle:model('petBattle'),petWalk:model('petBattle')},
 animationMap:{battle:{idle:'Idle',attack:'Attack',die:'Die',spawn:'Start'},battleBack:{idle:'Idle',attack:'Attack',spawn:'Start',die:null},walk:{idle:'Default',move:'Move'},petBattle:{idle:'Idle',move:'Idle',attack:'Attack',die:'Die',spawn:'Start',e:'Skill',rAttack:'Skill_2'},petWalk:{idle:'Idle',move:'Idle',attack:'Attack',die:'Die',spawn:'Start',e:'Skill',rAttack:'Skill_2'}},
 animationDurations:Object.fromEntries(Object.entries(inspection.models).map(([k,r])=>[k,Object.fromEntries(r.animations.map(a=>[a.name,a.duration]))])),
 attackContact:{doctor:.4333333373069763,pet:.23333333432674408,petSkill:.36666667461395264,petMeltdown:.6666666865348816},
 avatar:url(src.images.avatar),portrait:url(src.images.portrait),icons:Object.fromEntries(Object.entries(src.icons).map(([k,v])=>[k,url(v)])),
 portraitFraming:{width:1024,height:1024,faceCenter:[501,159],eye:[503,155],eyes:[[486,160],[525,150]],faceWidth:80,faceBounds:[460,115,543,202],alphaBounds:src.images.portrait.alphaBounds,measurement:'Source 1024 native portrait canvas; eye/face values visually measured for card framing, not crop'},
 calibration:{method:'31 evenly spaced source-animation samples, Skeleton.getBounds at native scale1; original skeleton/UV unchanged',doctorIdle:doctor,doctorMove:walk,petIdle:pet,
   petToDoctorIdleHeight:pet.height/doctor.height,doctorFootOffset:-doctor.minY,walkFootOffset:-walk.minY,petFootOffset:-pet.minY,
   commonNativeScale:src.models.battle.nativeScale,proposedDoctorWorldHeight:6.6,proposedSkeletonScale:6.6/doctor.height,
   proposedPetWorldHeight:6.6*pet.height/doctor.height,footOffsetConvention:'Add footOffset*skeletonScale to local Y before billboard projection; keep scale same for doctor and beast.'},
 warnings:['Traditional beast source has no authored Move: play its original Idle while translating, use separate skeleton instance per pet.','Back rig has no Die; death must route to front rig.','Native source Start includes a large deployment ingress offset and must not determine body scale.','Pet Skill/Skill_2 event mapping is provisional until original token ability source is audited; complete original clips are retained.','Standalone asset extraction is not proof of actual MOBA timing, shader, viewport or audio integration.']};
fs.writeFileSync(path.join(base,'assets-meta.json'),JSON.stringify(meta,null,2)+'\n');console.log(JSON.stringify({file:path.join(base,'assets-meta.json'),petToDoctorIdleHeight:meta.calibration.petToDoctorIdleHeight,footOffsets:[meta.calibration.doctorFootOffset,meta.calibration.petFootOffset]}));
