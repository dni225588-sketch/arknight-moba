"""Independent formula/binding notes from the exported native shader DXBC."""
from pathlib import Path
import hashlib, json

HERE = Path(__file__).resolve().parent
def sha(p): return hashlib.sha256(p.read_bytes()).hexdigest()

rows = []
for family in ['Dissolve Add', 'Dissolve AB', 'Dissolve AB Double']:
    stem = 'Torappu_Particles_Dissolve_' + family
    source = HERE / (stem + '.json'); data = json.loads(source.read_text(encoding='utf-8'))
    p = data['m_ParsedForm']['m_SubShaders'][0]['m_Passes'][0]
    names = {i: n for n, i in p['m_NameIndices']}
    uniforms = {}
    for label in ['progVertex', 'progFragment']:
        param = p[label]['m_CommonParameters']; bindings = {b['m_NameIndex']: b['m_Index'] for b in param['m_ConstantBufferBindings']}
        uniforms[label] = {'textures': [{**r, 'name': names[r['m_NameIndex']]} for r in param['m_TextureParams']],
                           'constants': [{'name': names[r['m_NameIndex']], 'cb': bindings[buffer['m_NameIndex']], 'byteOffset': r['m_Index'], 'dimension': r['m_Dim']} for buffer in param['m_ConstantBuffers'] for r in buffer['m_VectorParams']]}
    fragment = HERE / (stem + '-p0-3.asm'); asm = fragment.read_text(encoding='utf-8')
    assert 'round_ne' in asm and 'div_sat' in asm and 'add r1.xyzw, v' in asm and 'mul_sat o0.w' in asm
    double = family.endswith('Double')
    if double: assert 'mul r0.x, r0.y, r0.x' in asm
    blend = p['m_State']['rtBlend0']; src, dst = blend['srcBlend']['val'], blend['destBlend']['val']
    assert src == 5 and dst == (1 if family.endswith('Add') else 10)
    assert p['m_State']['culling']['val'] == 0 and p['m_State']['zWrite']['val'] == 0
    rows.append({'shader': data['m_ParsedForm']['m_Name'], 'sourceJSONSHA256': sha(source), 'nativeProvenance': json.loads((HERE / (stem+'-provenance.json')).read_text(encoding='utf-8')),
                 'bindings': uniforms, 'fragmentAssembly': fragment.name, 'fragmentAssemblySHA256': sha(fragment),
                 'formula': {'mask': 'saturate((noiseRed - amount + borderWidth * (1 - roundEven(amount + 0.5))) / borderWidth)',
                             'color': 'C = 2 * vertexColorRGBA * TintColorRGBA * MainTexRGBA(uv * MainTex_ST.xy + MainTex_ST.zw)',
                             'rgb': 'C.rgb', 'alpha': 'saturate(C.a * mask01 * mask02)' if double else 'saturate(C.a * mask)',
                             'noiseUV': ['uv * _DissolveTex_01_ST.xy + _DissolveTex_01_ST.zw','uv * _DissolveTex_02_ST.xy + _DissolveTex_02_ST.zw'] if double else ['uv * _DissolveTex_ST.xy + _DissolveTex_ST.zw']},
                 'blend': {'rgb': ['SrcAlpha', 'One' if dst == 1 else 'OneMinusSrcAlpha'], 'cull': 'Off', 'zWrite': 'Off'},
                 'endpoints': {'amount0': 'roundEven(0.5)=0, noise+width gives full mask for native [0,1] noise', 'amount1': 'roundEven(1.5)=2, noise-1-width gives zero mask', 'interior': 'for 0<amount<1, roundEven(amount+0.5)=1; compensation is zero'}})

anchor = HERE / 'Torappu_Particles_Disturb_Disturb Anchor-p0-7.asm'
text = anchor.read_text(encoding='utf-8')
assert 'if_nz cb0[2].y' in text and 'mad r0.xy, r0.zwzz, cb0[4].xyxx, cb0[4].zwzz' in text and 'mul_sat r1.x, r0.x, r1.x' in text and 'mov o0.xyzw, r1.yzwx' in text
result = {'passed': True, 'kind': 'native-shader-formula-diagnostic', 'productWrites': False, 'families': rows,
          'anchorDissolveBranch': {'assembly': anchor.name, 'assemblySHA256': sha(anchor), 'toggle': '_ToggleUseDissolve (integer CB0[2].y, original if_nz)',
                                    'uv': 'Already-disturbed uv before _MainTex_ST and _UVTween, transformed by independent _DissolveTex_ST',
                                    'mask': rows[0]['formula']['mask'], 'enabled': 'out.a=saturate(previousAlpha*mask), RGB unchanged',
                                    'disabled': 'Preserve previous alpha without this additional saturation',
                                    'priorColor': 'C=2*MainTexRGBA*MainColorRGBA*vertexColorRGBA; multiply all RGBA by 1+MainColorACtrl*(MainColor.a-1)'},
          'animation': {'streamed': '((coeff[0]*dt+coeff[1])*dt+coeff[2])*dt+coeff[3], using preceding native key at time t-key.time',
                        'dense': 'sample position=(time-beginTime)*sampleRate, linear interpolation between adjacent original samples',
                        'constant': 'Original constant scalar per flattened binding channel'},
          'interpretation': 'Formulas transcribed from the original exported DXBC plus native parameter offsets; not visual acceptance.'}
(HERE / 'dissolve-formulas.json').write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding='utf-8')
print(json.dumps({'passed':True,'families':len(rows),'report':str(HERE/'dissolve-formulas.json')}))
