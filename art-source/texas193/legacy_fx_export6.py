# -*- coding: utf-8 -*-
"""
fx_export6.py -- rich Arknights effect exporter (Phases A3 + D1/D2/D3).

Usage:
  py -3 fx_export6.py <hero.ab> <out.json> [TEXDIR] [TEXIDX]

Outputs one JSON:
  {
    "systems":  [ {name, chain, path, effect, pos, ... full ParticleSystem modules ... } ],
    "effects":  [ {name, pos, rot, scale, cfg:{...28 fields...}, body:{...}, systems:[names], trails:[names], children:[names]} ],
    "trails":   [ {name, time, widthCurve, minVertexDistance, colors, numCapVertices, numCornerVertices,
                   textureMode, alignment, material, shader, ...} ],
    "drivers":  [ {name, path, fields:{xspeed, yspeed, ...}} ],
    "meshes":   {name: {v, uv, tri}},
    "shaders":  {name: {srcBlend, dstBlend, zwrite, ztest, cull, keywords}},
    "materials":{name: {shader, texenv, colors, floats}},
    "textures": {pathid: name}
  }
"""
import os
import sys
import json
import struct

import lz4.block
import UnityPy
from UnityPy.enums.BundleFile import CompressionFlags
from UnityPy.helpers import CompressionHelper


def _read_extra(data, cur, mx):
    l = 0
    while cur < mx:
        b = data[cur]
        l += b
        cur += 1
        if b != 0xFF:
            break
    return l, cur


def decompress_lz4ak(compressed_data, uncompressed_size):
    ip = 0
    op = 0
    fixed = bytearray(compressed_data)
    cs = len(fixed)
    while ip < cs:
        ll = fixed[ip] & 0xF
        ml = (fixed[ip] >> 4) & 0xF
        fixed[ip] = (ll << 4) | ml
        ip += 1
        if ll == 0xF:
            l, ip = _read_extra(fixed, ip, cs)
            ll += l
        ip += ll
        op += ll
        if op >= uncompressed_size:
            break
        offset = (fixed[ip] << 8) | fixed[ip + 1]
        fixed[ip] = offset & 0xFF
        fixed[ip + 1] = (offset >> 8) & 0xFF
        ip += 2
        if ml == 0xF:
            l, ip = _read_extra(fixed, ip, cs)
            ml += l
        ml += 4
        op += ml
    return lz4.block.decompress(bytes(fixed), uncompressed_size)


CompressionHelper.DECOMPRESSION_MAP[CompressionFlags.LZHAM] = decompress_lz4ak

AB = sys.argv[1]
OUT = sys.argv[2] if len(sys.argv) > 2 else 'fx6.json'
TEXDIR = sys.argv[3] if len(sys.argv) > 3 else None
TEXIDX = sys.argv[4] if len(sys.argv) > 4 else None
GIDX = {}
if TEXIDX and os.path.exists(TEXIDX):
    try:
        GIDX = json.load(open(TEXIDX, 'r', encoding='utf-8'))
    except Exception:
        GIDX = {}


# ---------------------------------------------------------------- curve helpers
def keys_of(curve):
    try:
        arr = curve.m_Curve
    except Exception:
        return None
    if not arr:
        return None
    out = {'t': [], 'v': [], 'in': [], 'out': [], 'mode': []}
    for k in arr:
        out['t'].append(round(float(k.time), 4))
        out['v'].append(round(float(k.value), 5))
        out['in'].append(round(float(getattr(k, 'inSlope', 0.0)), 4))
        out['out'].append(round(float(getattr(k, 'outSlope', 0.0)), 4))
        out['mode'].append(int(getattr(k, 'interp', 0) or 0))
    return out


def mmfull(c):
    """Full MinMaxCurve: state, min, max, multiplier, maxCurve, minCurve."""
    if c is None:
        return None
    d = {}
    try:
        d['state'] = int(c.minMaxState)
    except Exception:
        d['state'] = 0
    try:
        d['min'] = round(float(c.minScalar), 5)
    except Exception:
        pass
    try:
        d['max'] = round(float(c.scalar), 5)
    except Exception:
        pass
    try:
        d['mult'] = round(float(c.curveMultiplier), 5)
    except Exception:
        pass
    kc = keys_of(getattr(c, 'maxCurve', None))
    if kc:
        d['curve'] = kc
    km = keys_of(getattr(c, 'minCurve', None))
    if km:
        d['minCurve'] = km
    return d


def grad_keys(grad):
    cc, aa = [], []
    try:
        nk = int(getattr(grad, 'm_NumColorKeys', 0) or 0)
        na = int(getattr(grad, 'm_NumAlphaKeys', 0) or 0)
    except Exception:
        nk = na = 0
    if nk <= 0:
        nk = 2 if getattr(grad, 'ctime1', 0) else 1
    if na <= 0:
        na = 2 if getattr(grad, 'atime1', 0) else 1
    for i in range(max(0, min(8, nk))):
        k = getattr(grad, 'key%d' % i, None)
        if k is None:
            continue
        cc.append([round(getattr(grad, 'ctime%d' % i, 0) / 65535.0, 4),
                   round(k.r, 4), round(k.g, 4), round(k.b, 4)])
    for i in range(max(0, min(8, na))):
        k = getattr(grad, 'key%d' % i, None)
        if k is None:
            continue
        aa.append([round(getattr(grad, 'atime%d' % i, 0) / 65535.0, 4), round(k.a, 4)])
    cc.sort(key=lambda x: x[0])
    aa.sort(key=lambda x: x[0])
    return cc, aa


def minmaxgradient(g):
    """Full MinMaxGradient incl. state, both gradients and both colors."""
    if g is None:
        return None
    d = {}
    try:
        d['state'] = int(g.minMaxState)
    except Exception:
        d['state'] = 0
    mc = cmm(getattr(g, 'maxColor', None))
    if mc:
        d['maxColor'] = mc
    mnc = cmm(getattr(g, 'minColor', None))
    if mnc:
        d['minColor'] = mnc
    for key, attr in (('grad', 'maxGradient'), ('minGrad', 'minGradient')):
        gr = getattr(g, attr, None)
        if gr is None:
            continue
        cc, aa = grad_keys(gr)
        if cc or aa:
            d[key] = {'c': cc, 'a': aa,
                      'mode': int(getattr(gr, 'm_Mode', 0) or 0),
                      'space': int(getattr(gr, 'm_ColorSpace', 0) or 0)}
    return d or None


def cmm(c):
    if c is None:
        return None
    try:
        return [round(c.r, 4), round(c.g, 4), round(c.b, 4), round(c.a, 4)]
    except Exception:
        return None


def num(x, d=0.0):
    if x is None:
        return d
    v = getattr(x, 'value', x)
    try:
        return float(v)
    except Exception:
        return d


def vec(v, n=3):
    if v is None:
        return None
    out = []
    for a in ('x', 'y', 'z')[:n]:
        try:
            out.append(round(float(getattr(v, a)), 4))
        except Exception:
            out.append(0.0)
    return out


def pptr_id(p):
    try:
        return p.m_PathID
    except Exception:
        return 0


# ---------------------------------------------------------------- mesh reader
_FMT_SIZE = {0: 4, 1: 2, 2: 1, 3: 1, 4: 2, 5: 2, 6: 1, 7: 1, 8: 2, 9: 2, 10: 4, 11: 4}
_FMT_CHAR = {0: 'f', 1: 'e', 2: 'B', 3: 'b', 4: 'H', 5: 'h', 6: 'B', 7: 'b', 8: 'H', 9: 'h', 10: 'I', 11: 'i'}
_FMT_NORM = {2: 255.0, 3: 127.0, 4: 65535.0, 5: 32767.0}


def read_mesh(d):
    try:
        vd = d.m_VertexData
        n = int(getattr(vd, 'm_VertexCount', 0) or 0)
        if n <= 0:
            return None
        ch = [(int(c.stream), int(c.offset), int(c.format), int(c.dimension)) for c in vd.m_Channels]
        raw = getattr(vd, 'm_DataSize', None)
        if not isinstance(raw, (bytes, bytearray)):
            raw = getattr(vd, 'm_Data', None)
        if not isinstance(raw, (bytes, bytearray)):
            raw = getattr(vd, '_typelessdata', None)
        if not isinstance(raw, (bytes, bytearray)):
            return None
        raw = bytes(raw)
        stride = 0
        for s, off, fmt, dim in ch:
            if dim <= 0:
                continue
            stride = max(stride, off + _FMT_SIZE.get(fmt, 4) * dim)
        if stride <= 0 or len(raw) < stride * n:
            return None

        def unpack(base, off, fmt, dim):
            sz = _FMT_SIZE.get(fmt, 4)
            fc = _FMT_CHAR.get(fmt, 'f')
            nrm = _FMT_NORM.get(fmt)
            out = []
            for k in range(dim):
                v = struct.unpack_from('<' + fc, raw, base + off + k * sz)[0]
                if nrm:
                    v = v / nrm
                out.append(round(float(v), 5))
            return out

        pc = ch[0]
        uvc = None
        uvc1 = None
        for i, c in enumerate(ch):
            if i and c[3] >= 2:
                if uvc is None:
                    uvc = c
                elif uvc1 is None:
                    uvc1 = c
        pos = []
        uv = []
        uv1 = []
        for i in range(n):
            base = i * stride
            pos.append(unpack(base, pc[1], pc[2], pc[3])[:3])
            if uvc is not None:
                uv.append(unpack(base, uvc[1], uvc[2], uvc[3])[:2])
            if uvc1 is not None:
                uv1.append(unpack(base, uvc1[1], uvc1[2], uvc1[3])[:2])
        ib = getattr(d, 'm_IndexBuffer', None)
        sub = getattr(d, 'm_SubMeshes', None) or []
        tri = []
        if isinstance(ib, (bytes, bytearray)):
            fmt0 = int(getattr(d, 'm_IndexFormat', 0) or 0)
            isz = 4 if fmt0 == 1 else 2
            if sub:
                fb = int(getattr(sub[0], 'firstByte', 0))
                cnt = int(getattr(sub[0], 'indexCount', 0))
            else:
                fb, cnt = 0, len(ib) // isz
            if cnt > 0 and fb + cnt * isz <= len(ib):
                tri = list(struct.unpack_from('<' + ('I' if fmt0 == 1 else 'H') * cnt, ib, fb))
        elif isinstance(ib, list):
            if sub:
                fmt0 = int(getattr(d, 'm_IndexFormat', 0) or 0)
                isz = 4 if fmt0 == 1 else 2
                fb = int(getattr(sub[0], 'firstByte', 0)) // isz
                cnt = int(getattr(sub[0], 'indexCount', 0))
                tri = [int(x) for x in ib[fb:fb + cnt]]
            else:
                tri = [int(x) for x in ib]
        out = {'v': pos, 'uv': uv, 'tri': tri}
        if uv1:
            out['uv1'] = uv1
        return out
    except Exception:
        return None


# ---------------------------------------------------------------- shader state
def shader_state(sh):
    st = {}
    try:
        form = sh.m_ParsedForm
        sub = form.m_SubShaders[0]
        p = sub.m_Passes[0]
        s = p.m_State
        for nm, attr in (('srcBlend', 'rtBlend0'), ('dstBlend', 'rtBlend1')):
            pass
        try:
            rb = s.rtBlend0
            st['srcBlend'] = int(getattr(rb, 'm_SrcBlend', 0) or 0)
            st['dstBlend'] = int(getattr(rb, 'm_DestBlend', 0) or 0)
        except Exception:
            pass
        for nm in ('rtZWrite', 'rtZTest', 'rtCull', 'rtOffsetFactor', 'rtOffsetUnits',
                   'rtAlphaToMask', 'rtColorMask', 'rtSeparateBlend'):
            try:
                st[nm] = int(getattr(s, nm))
            except Exception:
                pass
        try:
            st['passName'] = str(getattr(p, 'm_Name', ''))
        except Exception:
            pass
        try:
            st['tags'] = {}
            for t in (getattr(p, 'm_Tags', None) or {}).get('tags', []):
                pass
        except Exception:
            pass
        try:
            kws = []
            for k in (getattr(sub, 'm_Keywords', None) or []):
                try:
                    kws.append(str(k))
                except Exception:
                    pass
            st['keywords'] = kws
        except Exception:
            pass
        try:
            st['lit'] = int(getattr(form, 'm_Lighting', 0) or 0)
        except Exception:
            pass
    except Exception:
        pass
    return st


# ---------------------------------------------------------------- load objects
print('[fx6] loading', AB)
env = UnityPy.load(AB)
objs = list(env.objects)
print('[fx6] objects', len(objs))

trans = {}
go_tr = {}
go_parent = {}          # goid -> parent goid
go_name_by_id = {}
tex_by_id = {}
mat_by_id = {}
shdr_by_id = {}
rend_by_go = {}
trail_by_go = {}
mesh_by_id = {}
mono_objs = []
ps_objs = []
skinned_by_go = {}

for obj in objs:
    tn = obj.type.name
    try:
        if tn in ('Transform', 'RectTransform'):
            t = obj.read()
            trans[obj.path_id] = t
            try:
                goid = t.m_GameObject.m_PathID
                go_tr[goid] = obj.path_id
                try:
                    go_parent[goid] = t.m_Father.read().m_GameObject.m_PathID
                except Exception:
                    pass
            except Exception:
                pass
        elif tn == 'GameObject':
            try:
                go_name_by_id[obj.path_id] = obj.read().m_Name
            except Exception:
                pass
        elif tn == 'Texture2D':
            tex_by_id[obj.path_id] = obj
        elif tn == 'Shader':
            try:
                d = obj.read()
                shdr_by_id[obj.path_id] = {'name': d.m_Name, 'state': shader_state(d)}
            except Exception:
                pass
        elif tn == 'Material':
            d = obj.read()
            texenv = {}
            try:
                for nm, e in d.m_SavedProperties.m_TexEnvs:
                    sc = getattr(e, 'm_Scale', None)
                    of = getattr(e, 'm_Offset', None)
                    texenv[nm] = {
                        'id': pptr_id(e.m_Texture),
                        's': [round(float(getattr(sc, 'x', 1.0)), 5), round(float(getattr(sc, 'y', 1.0)), 5)],
                        'o': [round(float(getattr(of, 'x', 0.0)), 5), round(float(getattr(of, 'y', 0.0)), 5)],
                    }
            except Exception:
                pass
            cols = {}
            try:
                for nm, c in d.m_SavedProperties.m_Colors:
                    cols[nm] = cmm(c)
            except Exception:
                pass
            flt = {}
            try:
                for nm, v in d.m_SavedProperties.m_Floats:
                    flt[nm] = round(float(v), 5)
            except Exception:
                pass
            shid = pptr_id(getattr(d, 'm_Shader', None))
            mat_by_id[obj.path_id] = {'name': d.m_Name, 'texenv': texenv, 'colors': cols,
                                      'floats': flt, 'shader_id': shid,
                                      'shader': (shdr_by_id.get(shid) or {}).get('name')}
        elif tn == 'Mesh':
            try:
                md = obj.read()
                mm = read_mesh(md)
                if mm:
                    mesh_by_id[obj.path_id] = (md.m_Name, mm)
            except Exception:
                pass
        elif tn == 'ParticleSystemRenderer':
            d = obj.read()
            try:
                rend_by_go[d.m_GameObject.m_PathID] = d
            except Exception:
                pass
        elif tn == 'TrailRenderer':
            d = obj.read()
            try:
                trail_by_go[d.m_GameObject.m_PathID] = d
            except Exception:
                pass
        elif tn == 'SkinnedMeshRenderer':
            d = obj.read()
            try:
                skinned_by_go[d.m_GameObject.m_PathID] = d
            except Exception:
                pass
        elif tn == 'ParticleSystem':
            ps_objs.append(obj)
        elif tn == 'MonoBehaviour':
            mono_objs.append(obj)
    except Exception:
        pass

print('[fx6] type counts: ps=%d mono=%d trail=%d skinned=%d mesh=%d mat=%d shader=%d trans=%d'
      % (len(ps_objs), len(mono_objs), len(trail_by_go), len(skinned_by_go), len(mesh_by_id),
         len(mat_by_id), len(shdr_by_id), len(trans)))


def go_name(goid):
    nm = go_name_by_id.get(goid)
    if nm:
        return nm
    try:
        return trans[go_tr.get(goid)].m_GameObject.read().m_Name
    except Exception:
        return '?'


def go_path(goid, limit=40):
    names = []
    g = goid
    n = 0
    while g and n < limit:
        names.append(go_name(g))
        g = go_parent.get(g)
        n += 1
    names.reverse()
    return '/'.join(names)


def local_trs(goid):
    tid = go_tr.get(goid)
    t = trans.get(tid)
    if t is None:
        return None
    try:
        lp = t.m_LocalPosition
        lr = t.m_LocalRotation
        ls = t.m_LocalScale
        return {'p': [round(lp.x, 5), round(lp.y, 5), round(lp.z, 5)],
                'r': [round(lr.x, 5), round(lr.y, 5), round(lr.z, 5), round(lr.w, 5)],
                's': [round(ls.x, 5), round(ls.y, 5), round(ls.z, 5)]}
    except Exception:
        return None


def world_pos(goid):
    p = [0.0, 0.0, 0.0]
    g = goid
    n = 0
    while g and n < 64:
        t = trans.get(go_tr.get(g))
        if t is None:
            break
        try:
            lp = t.m_LocalPosition
            p[0] += lp.x
            p[1] += lp.y
            p[2] += lp.z
        except Exception:
            pass
        g = go_parent.get(g)
        n += 1
    return [round(p[0], 4), round(p[1], 4), round(p[2], 4)]


# ---------------------------------------------------------------- effect roots
EFFECT_FIELDS = ('_spawnLocation', '_bodyTransofrm', '_delayToPlay', '_holdByOwner',
                 '_useBodyRotation', '_rotateType', '_mainDir', '_flipZ')

effects = []          # list of dicts
root_by_goid = {}     # goid -> effect dict
drivers = []

for obj in mono_objs:
    try:
        d = obj.read()
    except Exception:
        continue
    dd = None
    try:
        dd = dict(d.__dict__)
    except Exception:
        dd = None
    if dd is None:
        try:
            dd = d.read_typetree()
        except Exception:
            continue
    names = set(dd.keys())
    if '_spawnLocation' in names and '_bodyTransofrm' in names:
        goid = pptr_id(getattr(d, 'm_GameObject', None))
        cfg = {}
        for k in dd.keys():
            if not k.startswith('_'):
                continue
            v = dd[k]
            if isinstance(v, (int, float, bool, str)) or v is None:
                cfg[k] = v
            else:
                gv = getattr(v, 'value', None)
                if isinstance(gv, (int, float, bool, str)):
                    cfg[k] = gv
        body = {}
        bt = getattr(d, '_bodyTransofrm', None)
        bid = pptr_id(bt)
        if bid:
            try:
                bgo = bt.read().m_GameObject.m_PathID
                body = {'path': go_path(bgo), 'trs': local_trs(bgo)}
            except Exception:
                pass
        sub = getattr(d, '_subFXDelayConfigs', None)
        subs = []
        try:
            for e in sub:
                subs.append({'name': getattr(e, 'name', None),
                             'delay': getattr(getattr(e, 'delay', None), 'value', None)})
        except Exception:
            pass
        if subs:
            cfg['_subFXDelayConfigs'] = subs
        rec = {'name': go_name(goid), 'path': go_path(goid), 'gameObject': goid,
               'pos': world_pos(goid), 'trs': local_trs(goid), 'cfg': cfg,
               'body': body, 'systems': [], 'trails': [], 'skinned': [], 'children': []}
        effects.append(rec)
        root_by_goid[goid] = rec
    else:
        # candidate flow-map driver (material animation) MonoBehaviour
        keys = ('xspeed', 'yspeed', 'useSecondMap', 'secondMapName', 'secondXSpeed',
                'secondYSpeed', 'protectMainUV', 'protectSecondUV', 'keepInitOffset')
        if any(k in names for k in keys):
            goid = pptr_id(getattr(d, 'm_GameObject', None))
            fields = {}
            for k in dd.keys():
                v = dd[k]
                if isinstance(v, (int, float, bool, str)) or v is None:
                    fields[k] = v
            drivers.append({'name': go_name(goid), 'path': go_path(goid), 'fields': fields})

print('[fx6] effects', len(effects), 'drivers', len(drivers))


def find_root(goid):
    """Walk up to the nearest effect root GameObject."""
    g = goid
    n = 0
    while g and n < 64:
        if g in root_by_goid:
            return root_by_goid[g]
        g = go_parent.get(g)
        n += 1
    return None


# ---------------------------------------------------------------- systems
def module_flag(m):
    try:
        return bool(m.enabled)
    except Exception:
        return None


out_systems = []
used_tex = {}
used_mesh = {}
seen_mesh = set()

for obj in ps_objs:
    d = obj.read()
    goid = d.m_GameObject.m_PathID
    root = find_root(goid)
    rec = {
        'name': go_name(goid),
        'path': go_path(goid),
        'chain': go_path(goid).split('/')[1:7],
        'effect': (root or {}).get('name'),
        'pos': world_pos(goid),
        'trs': local_trs(goid),
        'len': round(float(d.lengthInSec), 4),
        'loop': bool(d.looping),
        'prewarm': bool(getattr(d, 'prewarm', False)),
        'sim': round(float(getattr(d, 'simulationSpeed', 1.0) or 1.0), 4),
        'space': int(getattr(d, 'moveWithTransform', 0) or 0),
        'scalingMode': int(getattr(d, 'scalingMode', 0) or 0),
    }
    try:
        sd = getattr(d, 'startDelay', None)
        rec['delay'] = round(float(sd.scalar), 4) if sd is not None else 0.0
        rec['delay_'] = mmfull(sd)
    except Exception:
        rec['delay'] = 0.0

    en = {}
    im = d.InitialModule
    en['init'] = module_flag(im)
    rec['maxP'] = int(im.maxNumParticles)
    rec['life'] = mmfull(im.startLifetime)
    rec['speed'] = mmfull(im.startSpeed)
    rec['size'] = mmfull(im.startSize)
    rec['size3d'] = mmfull(getattr(im, 'startSizeY', None)) if hasattr(im, 'startSizeY') else None
    rec['rot'] = mmfull(im.startRotation)
    rec['grav'] = mmfull(im.gravityModifier)
    rec['startColor'] = minmaxgradient(im.startColor)
    rec['simSpeed'] = mmfull(getattr(im, 'simulationSpeed', None))
    for a in ('startRotationX', 'startRotationY'):
        try:
            rec[a] = mmfull(getattr(im, a))
        except Exception:
            pass

    sm = d.ShapeModule
    en['shape'] = module_flag(sm)
    shape = {'type': int(getattr(sm, 'type', 0) or 0),
             'angle': round(num(getattr(sm, 'angle', 0)), 3),
             'radius': round(num(getattr(sm, 'radius', 0)), 4),
             'thickness': round(num(getattr(sm, 'radiusThickness', 1)), 4),
             'arc': round(num(getattr(sm, 'arc', 360)), 3),
             'placement': getattr(sm, 'placementMode', None),
             'position': vec(getattr(sm, 'position', None)),
             'rotation': vec(getattr(sm, 'rotation', None)),
             'scale': vec(getattr(sm, 'scale', None)),
             'randomDir': round(num(getattr(sm, 'randomDirectionAmount', 0)), 4),
             'sphericalDir': round(num(getattr(sm, 'sphericalDirectionAmount', 0)), 4),
             'alignToDir': bool(getattr(sm, 'alignToDirection', False)),
             'radiusMode': getattr(sm, 'radiusMode', None),
             'meshShape': None, 'box': None, 'length': round(num(getattr(sm, 'length', 0)), 4)}
    ms = getattr(sm, 'mesh', None)
    if ms is not None:
        try:
            shape['meshShape'] = ms.read().m_Name
        except Exception:
            pass
    try:
        bs = getattr(sm, 'scale', None)
        if bs is not None:
            shape['box'] = [round(num(getattr(bs, 'x', 0)), 4), round(num(getattr(bs, 'y', 0)), 4), round(num(getattr(bs, 'z', 0)), 4)]
    except Exception:
        pass
    rec['shape'] = shape

    em = d.EmissionModule
    en['emission'] = module_flag(em)
    bursts = []
    try:
        for b in em.m_Bursts:
            bursts.append({'t': round(float(b.time), 4),
                           'n': [round(float(c.scalar), 3) for c in getattr(b, 'countCurve', None).__dict__.values()] if False else round(float(b.countCurve.scalar), 3),
                           'repeat': round(float(b.repeatInterval), 4),
                           'cycles': int(getattr(b, 'cycleCount', 1) or 1),
                           'prob': round(float(getattr(b, 'probability', 0.0) or 0.0), 4)})
    except Exception:
        pass
    rec['bursts'] = bursts
    rec['rate'] = round(num(getattr(em, 'rateOverTime', None)), 3)
    rec['rateDist'] = round(num(getattr(em, 'rateOverDistance', None)), 3)

    cm = d.ColorModule
    en['color'] = module_flag(cm)
    rec['color'] = minmaxgradient(getattr(cm, 'gradient', None))
    rec['colorBySpeed'] = None

    szm = d.SizeModule
    en['size'] = module_flag(szm)
    rec['sizeCurve'] = mmfull(getattr(szm, 'curve', None))
    rec['sizeSpeed'] = mmfull(getattr(szm, 'y', None))
    rec['sizeSeparate'] = bool(getattr(szm, 'separateAxes', False))

    rm = d.RotationModule
    en['rotation'] = module_flag(rm)
    rec['rotOverLife'] = mmfull(getattr(rm, 'curve', None))
    rec['rotSpeed'] = mmfull(getattr(rm, 'angularVelocity', None))
    rec['rotSeparate'] = bool(getattr(rm, 'separateAxes', False))

    vm = d.VelocityModule
    en['velocity'] = module_flag(vm)
    rec['vel'] = {'x': mmfull(getattr(vm, 'x', None)), 'y': mmfull(getattr(vm, 'y', None)),
                  'z': mmfull(getattr(vm, 'z', None)),
                  'orbitalX': mmfull(getattr(vm, 'orbitalX', None)),
                  'orbitalY': mmfull(getattr(vm, 'orbitalY', None)),
                  'orbitalZ': mmfull(getattr(vm, 'orbitalZ', None)),
                  'radial': mmfull(getattr(vm, 'radial', None)),
                  'speedMod': mmfull(getattr(vm, 'speedModifier', None)),
                  'space': int(getattr(vm, 'space', 0) or 0)}

    lm = d.ClampVelocityModule
    en['limit'] = module_flag(lm)
    rec['limit'] = {'drag': mmfull(getattr(lm, 'drag', None)),
                    'dampen': mmfull(getattr(lm, 'dampen', None)),
                    'mag': mmfull(getattr(lm, 'magnitude', None)),
                    'x': mmfull(getattr(lm, 'x', None)),
                    'y': mmfull(getattr(lm, 'y', None)),
                    'z': mmfull(getattr(lm, 'z', None)),
                    'separate': bool(getattr(lm, 'separateAxes', False)),
                    'space': int(getattr(lm, 'space', 0) or 0)}

    fm = getattr(d, 'ForceModule', None)
    en['force'] = module_flag(fm) if fm is not None else None
    if fm is not None:
        rec['force'] = {'x': mmfull(getattr(fm, 'x', None)), 'y': mmfull(getattr(fm, 'y', None)),
                        'z': mmfull(getattr(fm, 'z', None)),
                        'randomize': bool(getattr(fm, 'randomizePerFrame', False)),
                        'space': int(getattr(fm, 'space', 0) or 0)}

    nm = d.NoiseModule
    en['noise'] = module_flag(nm)
    rec['noise'] = {'strength': mmfull(getattr(nm, 'strength', None)),
                    'freq': round(float(getattr(nm, 'frequency', 0) or 0), 4),
                    'damping': bool(getattr(nm, 'damping', False)),
                    'octaves': int(getattr(nm, 'octaves', 1) or 1),
                    'octaveMult': round(float(getattr(nm, 'octaveMultiplier', 0) or 0), 4),
                    'octaveScale': round(float(getattr(nm, 'octaveScale', 0) or 0), 4),
                    'scroll': round(float(getattr(getattr(nm, 'scrollSpeed', None), 'scalar', 0) or 0), 4),
                    'quality': getattr(nm, 'quality', None),
                    'remap': mmfull(getattr(nm, 'remap', None))}

    tm = d.TrailModule
    en['trail'] = module_flag(tm)
    rec['trailModule'] = {'life': mmfull(getattr(tm, 'lifetime', None)),
                          'minDist': round(float(getattr(tm, 'minVertexDistance', 0) or 0), 4),
                          'ratio': round(float(getattr(tm, 'ratio', 1) or 1), 4),
                          'mode': getattr(tm, 'mode', None),
                          'width': mmfull(getattr(tm, 'widthOverTrail', None)),
                          'color': minmaxgradient(getattr(tm, 'colorOverTrail', None)),
                          'lifetimeMultiplier': round(float(getattr(tm, 'lifetimeMultiplier', 1) or 1), 4)}

    subm = d.SubModule
    en['sub'] = module_flag(subm)
    subs = []
    try:
        for se in getattr(subm, 'subEmitters', []):
            e = {'type': int(getattr(se, 'type', 0) or 0)}
            for a in ('emitProbability', 'emitProbabilityMultiplier'):
                try:
                    e[a] = round(float(getattr(se, a)), 4)
                except Exception:
                    pass
            try:
                e['emitter'] = se.emitter.read().m_GameObject.read().m_Name
            except Exception:
                pass
            subs.append(e)
    except Exception:
        pass
    rec['sub'] = subs

    uv = d.UVModule
    en['uv'] = module_flag(uv)
    rec['uv'] = {'tx': int(getattr(uv, 'tilesX', 1) or 1),
                 'ty': int(getattr(uv, 'tilesY', 1) or 1),
                 'mode': getattr(uv, 'mode', None),
                 'cycles': round(float(getattr(getattr(uv, 'cycles', None), 'value', getattr(uv, 'cycleCount', 1)) or 1), 3) if False else float(getattr(uv, 'cycles', 1) or 1),
                 'fps': round(float(getattr(uv, 'fps', 30) or 30), 2),
                 'frameOverTime': mmfull(getattr(uv, 'frameOverTime', None)),
                 'startFrame': mmfull(getattr(uv, 'startFrame', None)),
                 'timeMode': getattr(uv, 'timeMode', None),
                 'animationType': getattr(uv, 'animationType', None),
                 'rowMode': getattr(uv, 'rowMode', None),
                 'uvChannelMask': int(getattr(uv, 'uvChannelMask', 0) or 0)}
    lm2 = getattr(d, 'LightsModule', None)
    en['lights'] = module_flag(lm2) if lm2 is not None else None
    rec['enabled'] = en

    r = rend_by_go.get(goid)
    if r is not None:
        rec['renderMode'] = int(getattr(r, 'm_RenderMode', 0) or 0)
        rec['sortMode'] = int(getattr(r, 'm_SortMode', 0) or 0)
        rec['sortingFudge'] = round(float(getattr(r, 'm_SortingFudge', 0) or 0), 3)
        rec['alignment'] = int(getattr(r, 'm_RenderAlignment', 0) or 0)
        rec['pivot'] = vec(getattr(r, 'm_Pivot', None))
        rec['normalDir'] = round(float(getattr(r, 'm_NormalDirection', 1) or 1), 4)
        rec['lengthScale'] = round(float(getattr(r, 'm_LengthScale', 1) or 1), 4)
        rec['velocityScale'] = round(float(getattr(r, 'm_VelocityScale', 0) or 0), 4)
        rec['cameraVelocityScale'] = round(float(getattr(r, 'm_CameraVelocityScale', 0) or 0), 4)
        rec['flip'] = vec(getattr(r, 'm_Flip', None))
        rec['materials'] = []
        try:
            for mp in r.m_Materials:
                pid = pptr_id(mp)
                mpd = mat_by_id.get(pid, {})
                ent = {'name': mpd.get('name'), 'shader': mpd.get('shader'),
                       'floats': mpd.get('floats'), 'colors': mpd.get('colors')}
                te = mpd.get('texenv', {}) or {}
                names = {}
                st = {}
                for k, e2 in te.items():
                    tid = e2.get('id') if isinstance(e2, dict) else e2
                    tn = None
                    if tid in tex_by_id:
                        try:
                            tn = tex_by_id[tid].read().m_Name
                            used_tex[tid] = tn
                        except Exception:
                            tn = None
                    elif str(tid) in GIDX:
                        tn = GIDX[str(tid)]
                    if tn:
                        names[k] = tn
                        if isinstance(e2, dict):
                            st[k] = {'s': e2.get('s'), 'o': e2.get('o')}
                ent['texenv'] = names
                ent['texenv_st'] = st
                ent['shaderState'] = (shdr_by_id.get(mpd.get('shader_id')) or {}).get('state')
                rec['materials'].append(ent)
                if names.get('_MainTex'):
                    rec['tex'] = names['_MainTex']
                    if len(rec['materials']) == 1:
                        rec['uvrect'] = st.get('_MainTex')
            if rec['materials']:
                m0 = rec['materials'][0]
                rec['mat'] = m0.get('name')
                rec['shader'] = m0.get('shader')
                rec['mcol'] = m0.get('colors')
                rec['mflt'] = m0.get('floats')
                rec['texenv'] = m0.get('texenv')
                rec['texenv_st'] = m0.get('texenv_st')
                rec['shaderState'] = m0.get('shaderState')
        except Exception:
            pass
        try:
            mpid = pptr_id(getattr(r, 'm_Mesh', None))
            if mpid and mpid in mesh_by_id and mpid not in seen_mesh:
                mname, mdata = mesh_by_id[mpid]
                used_mesh[mname] = mdata
                seen_mesh.add(mpid)
            if mpid and mpid in mesh_by_id:
                rec['mesh'] = mesh_by_id[mpid][0]
        except Exception:
            pass
        try:
            rec['trailMat'] = pptr_id(getattr(r, 'm_TrailMaterial', None))
        except Exception:
            pass

    if root is not None:
        root['systems'].append(rec['name'])
    out_systems.append(rec)

# ---------------------------------------------------------------- trails
out_trails = []
for goid, d in trail_by_go.items():
    root = find_root(goid)
    rec = {'name': go_name(goid), 'path': go_path(goid), 'effect': (root or {}).get('name'),
           'pos': world_pos(goid), 'trs': local_trs(goid)}
    for attr, key in (('m_Time', 'time'), ('m_MinVertexDistance', 'minDist'),
                      ('m_WidthMultiplier', 'widthMul'), ('m_NumCornerVertices', 'cornerVerts'),
                      ('m_NumCapVertices', 'capVerts'), ('m_TextureMode', 'textureMode'),
                      ('m_Alignment', 'alignment'), ('m_Autodestruct', 'autodestruct'),
                      ('m_Emitting', 'emitting')):
        try:
            rec[key] = round(float(getattr(d, attr)), 5)
        except Exception:
            pass
    try:
        rec['widthCurve'] = keys_of(d.m_WidthCurve)
    except Exception:
        pass
    try:
        cc, aa = grad_keys(d.m_Colors.maxGradient if hasattr(d.m_Colors, 'maxGradient') else None)
        rec['colors'] = {'c': cc, 'a': aa}
    except Exception:
        pass
    try:
        pid = pptr_id(d.m_Materials[0])
        mpd = mat_by_id.get(pid, {})
        rec['material'] = mpd.get('name')
        rec['shader'] = mpd.get('shader')
        te = mpd.get('texenv', {}) or {}
        names = {}
        st = {}
        for k, e2 in te.items():
            tid = e2.get('id') if isinstance(e2, dict) else e2
            tn = None
            if tid in tex_by_id:
                try:
                    tn = tex_by_id[tid].read().m_Name
                    used_tex[tid] = tn
                except Exception:
                    tn = None
            elif str(tid) in GIDX:
                tn = GIDX[str(tid)]
            if tn:
                names[k] = tn
                if isinstance(e2, dict):
                    st[k] = {'s': e2.get('s'), 'o': e2.get('o')}
        rec['texenv'] = names
        rec['texenv_st'] = st
        rec['tex'] = names.get('_MainTex')
    except Exception:
        pass
    if root is not None:
        root['trails'].append(rec['name'])
    out_trails.append(rec)

# ---------------------------------------------------------------- skinned meshes
out_skinned = []
for goid, d in skinned_by_go.items():
    root = find_root(goid)
    mpid = pptr_id(getattr(d, 'm_Mesh', None))
    mname = None
    if mpid and mpid in mesh_by_id:
        mname = mesh_by_id[mpid][0]
        if mpid not in seen_mesh:
            used_mesh[mname] = mesh_by_id[mpid][1]
            seen_mesh.add(mpid)
    rec = {'name': go_name(goid), 'path': go_path(goid), 'effect': (root or {}).get('name'),
           'mesh': mname, 'pos': world_pos(goid), 'trs': local_trs(goid)}
    out_skinned.append(rec)

# children of each effect (direct children GameObject names)
for rec in effects:
    kids = []
    for g, p in go_parent.items():
        if p == rec['gameObject']:
            kids.append(go_name(g))
    rec['children'] = kids

data = {
    'source': os.path.basename(AB),
    'systems': out_systems,
    'effects': effects,
    'trails': out_trails,
    'skinned': out_skinned,
    'drivers': drivers,
    'meshes': used_mesh,
    'shaders': {k: v for k, v in shdr_by_id.items()},
    'textures': {str(k): v for k, v in used_tex.items()},
}
with open(OUT, 'w', encoding='utf-8') as f:
    json.dump(data, f, ensure_ascii=False, separators=(',', ':'))
print('[fx6] wrote %s systems=%d effects=%d trails=%d skinned=%d drivers=%d meshes=%d tex=%d'
      % (OUT, len(out_systems), len(effects), len(out_trails), len(out_skinned),
         len(drivers), len(used_mesh), len(used_tex)))

noeffect = sum(1 for s in out_systems if not s.get('effect'))
texless = sum(1 for s in out_systems if not s.get('tex'))
print('[fx6] systems without effect root: %d ; without texture: %d' % (noeffect, texless))

if TEXDIR:
    os.makedirs(TEXDIR, exist_ok=True)
    from PIL import Image
    saved = 0
    for pid, nm in used_tex.items():
        try:
            img = tex_by_id[pid].read().image
            img.save(os.path.join(TEXDIR, str(nm).replace('#', '_') + '.png'))
            saved += 1
        except Exception as e:
            print('[fx6] tex fail', nm, e)
    print('[fx6] saved textures', saved)
