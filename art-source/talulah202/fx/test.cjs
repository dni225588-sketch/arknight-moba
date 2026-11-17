'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {createTalulahFx202,boundary}=require('./events.cjs'),spec=require('../spec.json');
const base=path.join(__dirname,'../preview/fx'),provenance=require('../preview/fx/provenance.json');
for(const file of provenance.materials){const data=fs.readFileSync(path.join(base,file.name+'.png'));assert.equal(data.subarray(0,8).toString('hex'),'89504e470d0a1a0a');assert.equal(crypto.createHash('sha256').update(data).digest('hex'),file.sha256);}
const operatorNative=require('./operator-native/provenance.json');for(const file of operatorNative.textures){const data=fs.readFileSync(path.join(__dirname,'operator-native',file.file));assert.equal(data.subarray(0,8).toString('hex'),'89504e470d0a1a0a');assert.equal(crypto.createHash('sha256').update(data).digest('hex'),file.sha256);}
const made=[],deleted=[];const adapter={create(x){const h={initial:structuredClone(x)};made.push(h);return h;},update(h,x){h.latest=structuredClone(x.geometry);},destroy(h){assert(!deleted.includes(h));deleted.push(h);}};
const fx=createTalulahFx202({adapter,map:{halfX:50,halfZ:50},maxActive:4});
const hero=(x=0,extra={})=>({id:'hero',x,z:0,alive:true,...extra}),target=(id='ally')=>({id,x:8,z:2,alive:true});
const ev=(id,phase,more={})=>({id,type:'talulah202',phase,from:'hero',x:0,z:0,life:1,...more});
const tick=(time,events=[],units=[hero(),target()])=>fx.frame({time,events,units});
assert.equal(boundary({x:0,z:0},{x:1,z:0},{halfX:50,halfZ:30}),50);
tick(1,[ev(1,'qStart',{duration:7}),ev(2,'qHit',{to:'ally',impactX:7,impactZ:1})]);assert.deepEqual(made.map(x=>x.initial.type),['qImpact'],'impact without a launch does not invent a sword swing');assert.deepEqual(made[0].initial.geometry.origin,{x:7,z:1});fx.clear();made.length=0;deleted.length=0;
tick(1.2,[{id:300,type:'attack',hero:'talulah',from:'hero',to:'ally',x:7,z:1,attackLaunched188:true,attack188Id:10},{id:301,type:'hit',hero:'talulah',from:'hero',to:'ally',x:7,z:1,n:12,attackLaunched188:true,attack188Id:10}]);assert.deepEqual(made.map(x=>x.initial.type),['basicBlade','basicImpact']);fx.clear();made.length=0;deleted.length=0;
tick(1.3,[{id:302,type:'attack',hero:'talulah',from:'hero',to:'ally',x:7,z:1,attackLaunched188:true,attack188Id:11},ev(303,'qHit',{to:'ally',impactX:7,impactZ:1,attack188Id:11})]);assert.deepEqual(made.map(x=>x.initial.type),['qBlade','qImpact'],'enhanced attack must not spawn basic effect');fx.clear();made.length=0;deleted.length=0;
tick(2,[{id:3,type:'hit',hero:'talulah',slot:1,from:'hero',to:'ally',x:7,z:1,n:20}]);assert.equal(made.at(-1).initial.type,'wImpact');assert.deepEqual(made.at(-1).initial.geometry.origin,{x:7,z:1});
tick(2,[{id:3,type:'hit',hero:'talulah',slot:1,from:'hero',to:'ally',x:7,z:1,n:20}]);assert.equal(made.length,1,'duplicate events do not replay');
tick(2.2,[{id:200,type:'hit',hero:'talulah',slot:1,from:'hero',to:'missing',x:3,z:4,n:20}]);assert.equal(made.length,1,'hidden target cannot leak through impact coordinates');
tick(2.5,[{id:203,type:'hit',hero:'talulah',slot:2,from:'hero',to:'missing',x:7,z:1,n:50}],[hero()]);assert.notEqual(made.at(-1).initial.type,'rImpact','hidden target leaked');tick(2.6,[{id:204,type:'hit',hero:'talulah',slot:2,from:'hero',to:'ally',x:7,z:1,n:50}]);assert.notEqual(made.at(-1).initial.type,'rImpact','legacy R hit cannot invent explosion geometry');tick(2.7,[ev(205,'rImpact',{to:'ally',wave:0,column:3,slot:6,impactX:7,impactZ:1,radius:spec.r.impactRadius,ox:0,oz:0,dirX:1,dirZ:0,width:spec.r.width,length:spec.r.length})]);assert.equal(made.at(-1).initial.type,'rImpact');assert.deepEqual(made.at(-1).initial.geometry.origin,{x:7,z:1});assert.equal(made.at(-1).initial.geometry.radius,spec.r.impactRadius);
tick(3,[ev(4,'shield',{to:'ally',kind:'e',duration:4})],[hero(),{...target(),talulahShieldLayers202:[{owner:'hero',kind:'e',value:80,remaining:4}]}]);assert.deepEqual(made.at(-1).latest.origin,{x:8,z:2});
tick(4,[],[hero()]);assert.equal(fx.stats().active,0,'hidden target removes shield');
tick(5,[ev(5,'wSlash',{dirX:1,dirZ:0})]);assert.equal(made.at(-1).initial.type,'wBlade');assert.equal(made.at(-1).initial.geometry.radius,spec.w.coneRange);assert.equal(made.at(-1).initial.geometry.angle,spec.w.coneAngle);
tick(6,[ev(6,'extraStart',{seq:7})],[hero(0,{talulah202:{dash:{seq:7}}})]);tick(6.1,[],[hero(1,{talulah202:{dash:{seq:7}}})]);assert.equal(made.at(-1).initial.type,'eTrail');assert.deepEqual(made.at(-1).initial.geometry.to,{x:1,z:0});
tick(6.2,[ev(7,'extraEnd',{seq:7})],[hero(1,{talulah202:{dash:null}})]);assert.equal(fx.stats().dashes,0);
const rain={origin:{x:0,z:0},dir:{x:1,z:0},life:1,width:spec.r.width,speed:spec.r.speed,active:[{born:10}]};
tick(10.2,[],[hero(0,{talulah202:{rain}})]);assert.equal(made.at(-1).initial.type,'rWave');assert(Math.abs(made.at(-1).latest.distance-7.6)<1e-8);assert.equal(made.at(-1).latest.width,spec.r.width);
tick(10.3,[],[]);assert.equal(fx.stats().active,0,'fog hides owner effects');
for(let i=0;i<40;i++)tick(20+i/100,[ev(20+i,'wSlash',{dirX:1,dirZ:0})]);assert(fx.stats().active<=4);fx.clear();assert.equal(fx.stats().active,0);assert.equal(made.length,deleted.length);fx.dispose();fx.dispose();
const fakeMetrics={geo:0,mat:0};
class Geo{constructor(){this.a={}}setAttribute(k,v){this.a[k]=v}getAttribute(k){return this.a[k]}dispose(){fakeMetrics.geo++}}
class Attr{constructor(a){this.array=new Float32Array(a)}}
class Obj{constructor(){this.position={set:(x,y,z)=>{this.position.x=x;this.position.y=y;this.position.z=z}};this.rotation={};this.children=[]}add(x){this.children.push(x)}}
class Mesh extends Obj{constructor(g,m){super();this.geometry=g;this.material=m}}
class Material{constructor(o){Object.assign(this,o)}dispose(){fakeMetrics.mat++}}
class Color{constructor(v){this.value=v}}
const THREE={BufferGeometry:Geo,Float32BufferAttribute:Attr,Group:Obj,Mesh,MeshBasicMaterial:Material,ShaderMaterial:Material,PlaneGeometry:Geo,Color,DoubleSide:2,AdditiveBlending:2,NormalBlending:1};
const scene={items:[],add(x){this.items.push(x)},remove(x){this.items.splice(this.items.indexOf(x),1)}};
const {createThreeTalulahAdapter}=require('./three-adapter.cjs');const texture={dispose(){throw Error('shared texture disposed')}};const threeAdapter=createThreeTalulahAdapter(THREE,scene,{fire_29:texture});const threeFx=createTalulahFx202({adapter:threeAdapter,map:{half:50}});
threeFx.frame({time:0,units:[hero()],events:[ev(1,'wSlash',{dirX:0,dirZ:1})]});assert.equal(scene.items.length,1);threeFx.clear();assert.equal(scene.items.length,0);assert(fakeMetrics.geo>0);assert.equal(fakeMetrics.geo,fakeMetrics.mat);
console.log(JSON.stringify({status:'pass',verifiedTextures:provenance.materials.length,effectsCreated:made.length,effectsDestroyed:deleted.length,sceneCleanup:true}));
