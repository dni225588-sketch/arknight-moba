"""Read native Texas Disturb Anchor DXBC for audit; never touches game."""
from pathlib import Path
import sys, json, hashlib, ctypes
HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE.parents[1]/'tools'))
import ark_spine_export as ark
from UnityPy.export.ShaderConverter import ShaderProgram
from UnityPy.helpers import CompressionHelper
from UnityPy.streams import EndianBinaryReader
AB=Path('D:/Hypergryph Launcher/games/Arknights Game/Arknights_Data/StreamingAssets/AB/Windows')
shader_name=next((v.split('=',1)[1] for v in sys.argv if v.startswith('--shader=')),'Torappu/Particles/Disturb/Disturb Anchor')
out=HERE/'material-diagnostic';out.mkdir(exist_ok=True)
dll=ctypes.WinDLL('D3DCompiler_47.dll');dll.D3DDisassemble.argtypes=[ctypes.c_void_p,ctypes.c_size_t,ctypes.c_uint,ctypes.c_char_p,ctypes.POINTER(ctypes.c_void_p)];dll.D3DDisassemble.restype=ctypes.c_long
def disassemble(raw):
    at=raw.find(b'DXBC')
    if at<0:return None
    code=raw[at:];code=code[:int.from_bytes(code[24:28],'little')];buf=ctypes.create_string_buffer(code);blob=ctypes.c_void_p();hr=dll.D3DDisassemble(buf,len(code),0,None,ctypes.byref(blob))
    if hr<0:
        print('DXBC disassembly error',hex(hr&0xffffffff),'bytes',len(code),'header',code[:40].hex())
        return None
    vt=ctypes.cast(blob,ctypes.POINTER(ctypes.POINTER(ctypes.c_void_p))).contents
    pointer=ctypes.WINFUNCTYPE(ctypes.c_void_p,ctypes.c_void_p)(vt[3])(blob)
    size=ctypes.WINFUNCTYPE(ctypes.c_size_t,ctypes.c_void_p)(vt[4])(blob)
    text=ctypes.string_at(pointer,size).decode('utf8').rstrip('\0');ctypes.WINFUNCTYPE(ctypes.c_ulong,ctypes.c_void_p)(vt[2])(blob)
    return text
env=ark.UnityPy.load(str(AB/'[uc]shaders.ab'))
for obj in env.objects:
    if obj.type.name!='Shader':continue
    data=obj.read();form=data.m_ParsedForm
    if form.m_Name!=shader_name:continue
    name=shader_name.replace('/','_');(out/(name+'.shader')).write_text(data.export(),encoding='utf8')
    (out/(name+'.json')).write_text(json.dumps(obj.read_typetree(),ensure_ascii=False,default=str),encoding='utf8')
    def entry(a,i):
        x=a[i];return x[0] if isinstance(x,list) else x
    rows=[]
    for i,platform in enumerate(data.platforms):
        if i>=len(data.offsets):break
        offset=entry(data.offsets,i);length=entry(data.compressedLengths,i);decoded=CompressionHelper.decompress_lz4(bytes(data.compressedBlob)[offset:offset+length],entry(data.decompressedLengths,i))
        program=ShaderProgram(EndianBinaryReader(decoded,endian='<'),obj.version)
        for j,p in enumerate(program.m_SubPrograms):
            if int(p.m_ProgramType) not in (15,17):continue
            raw=bytes(p.m_ProgramCode);text=disassemble(raw)
            if text:
                file=name+f'-p{i}-{j}.asm';(out/file).write_text(text,encoding='utf8');at=raw.find(b'DXBC');code=raw[at:];code=code[:int.from_bytes(code[24:28],'little')];rows.append({'file':file,'platform':int(platform),'programType':int(p.m_ProgramType),'keywords':p.m_Keywords,'programBlobSHA256':hashlib.sha256(raw).hexdigest(),'DXBC_SHA256':hashlib.sha256(code).hexdigest(),'assemblySHA256':hashlib.sha256((out/file).read_bytes()).hexdigest()})
    (out/('anchor-provenance.json' if shader_name.endswith('Disturb Anchor') else name+'-provenance.json')).write_text(json.dumps({'shader':form.m_Name,'pathID':str(obj.path_id),'rawSHA256':hashlib.sha256(obj.get_raw_data()).hexdigest(),'programs':rows},indent=2),encoding='utf8')
    print(json.dumps({'shader':form.m_Name,'programs':len(rows)}));break
else:raise RuntimeError('Native Anchor shader not found')
