'use strict';
const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path'), vm=require('node:vm');
const parent=require('../../docs/releases/MAP-ART-001-b2-source.json');
const game=path.resolve(__dirname,'../..',parent.game);
let serialized;
function bake() {
  if(serialized)return serialized;
  const src=require('./wall-fallback.cjs').transform(fs.readFileSync(path.join(game,'assets',parent.runtime),'utf8'));
  function cut(first,last,from=0){const a=src.indexOf(first,from),b=src.indexOf(last,a+first.length);assert(a>=0&&b>a);return src.slice(a,b);}
  const ctx=vm.createContext({THREE:require(path.join(game,'assets','72c8a8302444fb39cb8e04be1f556b2fdca798e606a99b4b37c8cfe3e3ee3272.js'))});
  vm.runInContext(cut(' function inside(p,ps)',' function is(m)',src.lastIndexOf('const Arena160=(()=>{'))+'\nconst Arena160={inside,segment};\n'+
    cut('function forestArea185(','function forestCells185(')+cut('function forestInset185(','function forestMaterial185(')+cut('function churchBoundary186(','function mapArt001BuildToe(')+cut('function mapArt001BuildToe(','function mapArt001AttachToe(')+cut('function cityArea188(','function cityRect188('),ctx);
  const map=JSON.parse(fs.readFileSync(path.join(game,'lan-config.json'))).map;
  Object.assign(ctx,{MAP:map,CHURCH186:{mode:'all'},churchEnabled186:()=>true});
  vm.runInContext(cut('function buildingFootprint167(','const buildingArenaBase167')+cut('function churchCovers186(','function churchBoundary186('),ctx);
  const pack=(Type,values)=>Buffer.from(Type.from(values).buffer).toString('base64');
  const cache=Object.create(null);
  for(const wall of map.walls23) {
    if(!ctx.churchCovers186(wall))continue;
    const ps=ctx.forestClean185(wall.points.map(({x,z})=>({x,z})));
    if(ps.length<3||ctx.forestArea185(ps)<.1)continue;
    const edge=ctx.churchBoundary186(ctx.forestInset185(ps,.35),ps), batch={positions:[],colors:[],indices:[]};
    let report=ctx.mapArt001BuildToe(ps,edge,.31,batch);
    if(!report.applied)report=ctx.mapArt001PartitionToe(ps,edge,.31,batch);
    if(!report.applied)continue;
    assert(batch.indices.every(i=>i>=0&&i<65536));
    cache[wall.id]=[JSON.stringify(ps),report,pack(Float32Array,batch.positions),pack(Float32Array,batch.colors),pack(Uint16Array,batch.indices)];
  }
  assert.equal(Object.keys(cache).length,46);
  serialized=JSON.stringify(cache);return serialized;
}
function mapArt001ReadFoot(id,outer,batch) {
  const row=mapArt001BakedFeet[id];
  if(!row||row[0]!==JSON.stringify(outer))return null;
  const unpack=(Type,base64)=>new Type(Uint8Array.from(atob(base64),c=>c.charCodeAt(0)).buffer);
  const start=batch.positions.length/3;
  for(const v of unpack(Float32Array,row[2]))batch.positions.push(v);
  for(const v of unpack(Float32Array,row[3]))batch.colors.push(v);
  for(const v of unpack(Uint16Array,row[4]))batch.indices.push(start+v);
  return {...row[1]};
}
function rewrite(src,undo){
  const old='? mapArt001BuildToe(ps, edge, foundation, wallToes001) : null;';
  const minimap='drawMinimap181.apply(this,arguments);const r=minimapRect181(),';
  const marker='function mapArt001AttachToe(root, batch) {';
  const pairs=[[old,'? (mapArt001ReadFoot(w.id,ps,wallToes001) || mapArt001BuildToe(ps, edge, foundation, wallToes001)) : null;'],
    [minimap,'drawMinimap181.apply(this,arguments);if(!TARGETING181.miniGoal&&!TARGETING181.viewPoint&&!(TARGETING181.cameraMode===\'free\'&&!TARGETING181.spaceHeld&&TARGETING181.freePoint))return;const r=minimapRect181(),'],
    [marker,'const mapArt001BakedFeet='+bake()+';\n'+mapArt001ReadFoot.toString()+'\n'+marker]];
  if(undo)pairs.reverse();
  for(const pair of pairs){const [a,b]=undo?pair.reverse():pair;assert.equal(src.split(a).length,2);src=src.replace(a,()=>b);}
  return src;
}
module.exports={transform:src=>rewrite(src,false),strip:src=>rewrite(src,true),bake,mapArt001ReadFoot};
