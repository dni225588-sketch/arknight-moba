'use strict';
// Parse original binaries and measure visible attachment bounds, not image size.
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert/strict');
const root=path.resolve(__dirname,'../../..'),base=path.join(root,'art-source/kaltsit201'),m=JSON.parse(fs.readFileSync(path.join(__dirname,'source-manifest.json')));
const runtime='31d2dba23ab3dd33a5340b55c3aa5b7760293962d6ec5e7f3994989dbe9f1759.js',ctx={console};vm.createContext(ctx);vm.runInContext(fs.readFileSync(path.join(root,'game/assets',runtime),'utf8'),ctx);const spine=ctx.spine;
const result={runtime,models:{}};
for(const [key,row]of Object.entries(m.models)){
 if(row.reuse)continue;
 const atlas=new spine.TextureAtlas(fs.readFileSync(path.join(base,row.atlas.source),'utf8'),()=>({getImage:()=>({width:row.png.width,height:row.png.height}),setFilters(){},setWraps(){}}));
 const data=new spine.SkeletonBinary(new spine.AtlasAttachmentLoader(atlas)).readSkeletonData(new Uint8Array(fs.readFileSync(path.join(base,row.skel.source))));assert.equal(data.version,'3.8.99');
 const bounds={};
 for(const a of data.animations){let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;const s=new spine.Skeleton(data),st=new spine.AnimationState(new spine.AnimationStateData(data));st.setAnimation(0,a.name,true);for(let i=0;i<=30;i++){s.setToSetupPose();st.clearTracks();st.setAnimation(0,a.name,false);st.update(a.duration*i/30);st.apply(s);s.updateWorldTransform();const off=new spine.Vector2(),size=new spine.Vector2();s.getBounds(off,size);if(size.x>0&&size.y>0){minX=Math.min(minX,off.x);minY=Math.min(minY,off.y);maxX=Math.max(maxX,off.x+size.x);maxY=Math.max(maxY,off.y+size.y)}}bounds[a.name]={minX,minY,maxX,maxY,width:maxX-minX,height:maxY-minY}}
 result.models[key]={version:data.version,nativeScale:row.nativeScale,animations:data.animations.map(a=>({name:a.name,duration:a.duration,events:a.timelines.filter(t=>t.events).flatMap(t=>t.events.map(e=>({time:e.time,name:e.data.name,int:e.intValue,float:e.floatValue,string:e.stringValue})))})),bounds};
}
fs.writeFileSync(path.join(__dirname,'inspection.json'),JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
