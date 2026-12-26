'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('../../../tools/browser-dependencies.cjs');
const root=path.resolve(__dirname,'../../..'),out=path.join(root,'reports/talulah202/fx-prototype');fs.mkdirSync(out,{recursive:true});
const three='D:/CodexBuild/ark-moba-grass199-native-20261109/game/assets/72c8a8302444fb39cb8e04be1f556b2fdca798e606a99b4b37c8cfe3e3ee3272.js';
const adapter=fs.readFileSync(path.join(__dirname,'three-adapter.cjs'),'utf8').replace('module.exports={createThreeTalulahAdapter};','window.createThreeTalulahAdapter=createThreeTalulahAdapter;');
const png=Object.fromEntries(['fire_29','star_21','smoke_26','trail_05','star_02','star_56'].map(n=>[n,'data:image/png;base64,'+fs.readFileSync(path.join(__dirname,'../preview/fx/'+n+'.png')).toString('base64')]));
for(const n of ['amiya2_08','yato2_02','zuole_sale_17_03','enemy_bldbld_02','trail_420','star_294','flow_363','flow_365','fire_78'])png[n]='data:image/png;base64,'+fs.readFileSync(path.join(__dirname,'operator-native',n+'.png')).toString('base64');
(async()=>{const browser=await chromium.launch({channel:'msedge',headless:true,args:['--use-angle=swiftshader','--enable-webgl']});try{const page=await browser.newPage({viewport:{width:1000,height:600}}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});await page.setContent('<body style="margin:0;background:#18202a"></body>');await page.addScriptTag({path:three});await page.addScriptTag({content:adapter});const result=await page.evaluate(async ({png,rWidth})=>{
 const textures={};for(const [name,uri]of Object.entries(png)){const tex=await new Promise((resolve,reject)=>new THREE.TextureLoader().load(uri,resolve,undefined,reject));tex.colorSpace=THREE.SRGBColorSpace;textures[name]=tex;}
 const scene=new THREE.Scene(),camera=new THREE.OrthographicCamera(-15,15,9,-9,.1,100);camera.position.set(0,25,0);camera.up.set(0,0,-1);camera.lookAt(0,0,0);
 const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setSize(1000,600);renderer.setClearColor(0x18202a);document.body.appendChild(renderer.domElement);
 const a=window.createThreeTalulahAdapter(THREE,scene,textures),cases=[
  {type:'wImpact',geometry:{origin:{x:-10,z:-3}}},
  {type:'wBlade',geometry:{origin:{x:-4,z:-5},dir:{x:0,z:1},radius:9,angle:100}},
  {type:'wShield',geometry:{origin:{x:6,z:-3}}},
  {type:'eTrail',geometry:{from:{x:-11,z:6},to:{x:-5,z:5}}},
  {type:'burnAura',geometry:{origin:{x:-9,z:2}}},
  {type:'rWave',geometry:{origin:{x:0,z:5},dir:{x:1,z:0},length:12,width:rWidth,distance:6}}
 ];const handles=cases.map(e=>{const h=a.create(e);a.update(h,{...e,age:.2});return h});renderer.render(scene,camera);const gl=renderer.getContext(),bad=gl.getError(),n=scene.children.length;
 window.__finish=()=>{handles.forEach(h=>a.destroy(h));renderer.render(scene,camera);const remaining=scene.children.length;renderer.dispose();for(const tex of Object.values(textures))tex.dispose();return remaining};return {bad,n};
 },{png,rWidth:require('../spec.json').r.width});assert.equal(result.n,6);assert.equal(result.bad,0);assert.deepEqual(errors,[]);await page.screenshot({path:path.join(out,'renderer-smoke.png')});assert.equal(await page.evaluate(()=>window.__finish()),0);console.log(JSON.stringify({passed:true,renderer:'Edge headless SwiftShader',systems:result.n,screenshot:path.join(out,'renderer-smoke.png'),limitations:['isolated rendering harness, not real game integration','software render, not device performance or aesthetic acceptance']}));}finally{await browser.close()}})().catch(e=>{console.error(e.stack);process.exitCode=1});
