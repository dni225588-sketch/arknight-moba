"""Export only playable Talulah oxi original effects using verified decoders.

Reads installed operator source and shared dependencies; never reads Black Snake
effect bundles, edits game files, or copies the whole resource tree.
"""
from pathlib import Path
import sys,json,hashlib
HERE=Path(__file__).resolve().parent
REPO=HERE.parents[2]
sys.path.insert(0,str(REPO/'tools'))
import ark_spine_export as ark
sys.path.insert(0,str(REPO.parent/'ark-moba-collaboration/reports/theresis-11-17-assets/schema'))
import resource_manifest as schema
sha=lambda b:hashlib.sha256(b).hexdigest()
source=REPO/'art-source/jian193/export_native_assets.py'
code=source.read_text(encoding='utf8')
def once(old,new):
 global code
 assert code.count(old)==1,old[:100]
 code=code.replace(old,new)
once('REPO = HERE.parents[1]','REPO = HERE.parents[2]')
once("EFFECT = 'battle/prefabs/effects/blkkgt.ab'","EFFECT = 'battle/prefabs/effects/oxi.ab'")
once("    'anon/dfba18b16546da2b44cbbe0fa4019066.bin', 'anon/88b3c3ecaaefa6003de730686dd5ac53.bin'",'    # Old Jian-only anonymous dependencies are deliberately excluded.')
idx=next(ark.ROOT.glob('*.idx'));mf=schema.ROOT_TYPE.GetRootAs(idx.read_bytes()[128:]);names=[mf.Bundles(i).Name().decode() for i in range(mf.BundlesLength())];row=mf.Bundles(names.index('battle/prefabs/effects/oxi.ab'));dependencies=[names[row.AllDependencies(i)] for i in range(row.AllDependenciesLength())]
start=code.index('DEPENDENCIES = [');end=code.index('\nLEGACY_SHA',start);code=code[:start]+'DEPENDENCIES = '+repr(dependencies)+'\n'+code[end:]
once("PREFIX = 'jian193:'","PREFIX = 'talulah202native:'")
once("paths = [root / r for r in [*DEPENDENCIES, EFFECT]]", "paths = [root / r for r in [*DEPENDENCIES, EFFECT]] + [root.parents[2] / 'Resources' / 'unity default resources']")
once("str(p.relative_to(root)).replace('\\\\', '/')", "(str(p.relative_to(root)).replace('\\\\', '/') if p.is_relative_to(root) else '@unity-default-resources')")
once("legacy = HERE / 'legacy_fx_export6.py'","legacy = REPO / 'art-source/jian193/legacy_fx_export6.py'")
once("name.startswith('dyn/battle/prefabs/effects/blkkgt_') and '#' not in name","name.startswith('dyn/battle/prefabs/effects/oxi_') and '#' not in name")
once('if len(containers) != 24:','if len(containers) != 17:')
once("raise RuntimeError('Expected the verified 24 original base-skin FX prefabs')","raise RuntimeError('Expected verified 17 playable Talulah original prefabs')")
once("if len(data['systems']) != 504:","if len(data['systems']) != 191:")
once("raise RuntimeError('Expected all 504 base-skin particle layers')","raise RuntimeError('Expected all 191 playable Talulah original particle layers')")
once("animations = json.loads(subprocess.check_output(['node', str(HERE / 'inspect_spine.cjs'), '--repo=' + str(REPO)], text=True, encoding='utf-8'))","animations = {'nativeKey':'char_4247_oxi','sourceModel':'art-source/talulah202/assets/model/source-manifest.json','baseSkinOnly':True}")
code=code.replace("'hero': 'jian'","'hero': 'talulah'").replace("'char_4116_blkkgt'","'char_4247_oxi'")
code=code.replace('Do not flatten 302-layer Skill_3 root into one playback.','Play distinct original prefab phases; do not flatten all skill phases into one playback.')
# Preserve the newer exact emission, noise and mesh birth modules as well.
newer=(REPO/'art-source/vfx194/mudrock/export_particles.py').read_text(encoding='utf8')
once('def main():',newer[newer.index('def mm_exact('):newer.index('def main():')]+'def main():')
start=code.index('        pd = tree(ps)\n');end=code.index("        row['nativeSize3D']",start)
native_start=newer.index('        pd = tree(ps)\n');native_end=newer.index("        row['nativeSize3D']",native_start)
code=code[:start]+newer[native_start:native_end]+"        row['nativeRawPS194'] = pd\n"+code[end:]
# The S3 projectile has no legacy Fx root marker. Its real prefab ancestry is unambiguous.
once("        row['transformChain'] = list(reversed(chain))", "        row['transformChain'] = list(reversed(chain))\n        row['effect'] = ancestry[-1]['name']")
once("root_row['config'] = next(e.get('cfg', {}) for e in data['effects'] if e['name'] == root_row['name'])", "root_row['config'] = next((e.get('cfg', {}) for e in data['effects'] if e['name'] == root_row['name']), {})")
once('        if isinstance(v, bytes):',"        if isinstance(v, float) and not __import__('math').isfinite(v):\n            return 'Infinity' if v > 0 else '-Infinity' if v < 0 else 'NaN'\n        if isinstance(v, bytes):")
once('        if isinstance(v, list):','        if isinstance(v, (list, tuple)):')
once("            row['native']['vertexStreams'] = tree(renderer.object_reader).get('m_VertexStreams')", "            renderer_tree=tree(renderer.object_reader)\n            assert 'm_UseCustomVertexStreams' in renderer_tree, 'Original renderer custom stream flag absent'\n            row['native']['vertexStreams'] = renderer_tree.get('m_VertexStreams')\n            row['native']['useCustomVertexStreams'] = bool(renderer_tree['m_UseCustomVertexStreams'])")
once("                if row.get('mat') == md['m_Name']:","""                blend.update({k:state_value(v) for k,v in [('srcBlendAlpha',rt.get('srcBlendAlpha',{})),('dstBlendAlpha',rt.get('destBlendAlpha',{})),('blendOp',rt.get('blendOp',{})),('blendOpAlpha',rt.get('blendOpAlpha',{}))]})
                saved=md.get('m_SavedProperties',{})
                full_material={'name':md['m_Name'],'shader':shader_form.get('m_Name'),'source':{'pathID':str(mat.path_id),'cab':mat.assets_file.name,'rawObjectSHA256':sha(mat.get_raw_data())},'shaderSource':{'pathID':str(shader.path_id),'cab':shader.assets_file.name,'rawObjectSHA256':sha(shader.get_raw_data())},'state':blend,'shaderState':blend,'mflt':{**saved_floats,'_SrcBlend':blend['srcBlend'],'_DstBlend':blend['dstBlend']},'mcol':{n:[c[k] for k in 'rgba'] for n,c in saved.get('m_Colors',[])},'texenv_st':{n:{'s':[v['m_Scale'][k] for k in 'xy'],'o':[v['m_Offset'][k] for k in 'xy']} for n,v in saved.get('m_TexEnvs',[])},'texenv':{n:PREFIX+ref(mat,v['m_Texture']).read().m_Name for n,v in saved.get('m_TexEnvs',[]) if v['m_Texture']['m_PathID']},'validKeywords':md.get('m_ValidKeywords',[]),'invalidKeywords':md.get('m_InvalidKeywords',[])}
                material_records[key(mat)].update(full_material)
                if row.get('mat') == md['m_Name']:
                    row['materialKey202']=key(mat)
                    row['materialNative194']=full_material""")
original_argv=sys.argv
sys.argv=[str(HERE/'export_operator.py'),'--ab-root',r'D:/Hypergryph Launcher/games/Arknights Game/Arknights_Data/StreamingAssets/AB/Windows','--out',str(HERE/'particles')]
try:exec(compile(code,str(HERE/'export_operator.py'),'exec'),{'__file__':str(HERE/'export_operator.py'),'__name__':'__main__'})
finally:sys.argv=original_argv
(HERE/'decoder-proof.json').write_text(json.dumps({'readSourceOnly':True,'operator':'char_4247_oxi','effectBundle':'battle/prefabs/effects/oxi.ab','sourceDecoder':str(source.relative_to(REPO)),'sourceDecoderSHA256':sha(source.read_bytes()),'selectedDecoderSHA256':sha(code.encode()),'exporterSHA256':sha(Path(__file__).read_bytes()),'blackSnakeBundlesRead':False,'gameWrites':False},ensure_ascii=False,indent=2)+'\n',encoding='utf8')
