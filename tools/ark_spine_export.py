"""List / extract Arknights character bundles (charpack).

Arknights uses a modified LZ4 ("lz4ak") that stock UnityPy cannot decompress.
The decoder below is the same one used by art-source/church186/native/extract_native.py,
verified against this client.

Run:
  py -3 -B tools/ark_spine_export.py --list char_4116_blkkgt
  py -3 -B tools/ark_spine_export.py --export char_4116_blkkgt --out .local/ark/char_4116_blkkgt
"""
import argparse, json, sys
from pathlib import Path

import lz4.block
import UnityPy
from UnityPy.enums.BundleFile import CompressionFlags
from UnityPy.helpers import CompressionHelper

ROOT = Path(r'D:\Hypergryph Launcher\games\Arknights Game\Arknights_Data\StreamingAssets\AB\Windows')


def extra(data, cur):
    result = 0
    while cur < len(data):
        value = data[cur]
        result += value
        cur += 1
        if value != 255:
            break
    return result, cur


def decompress_lz4ak(compressed, size):
    fixed = bytearray(compressed)
    ip = op = 0
    while ip < len(fixed):
        ll, ml = fixed[ip] & 15, (fixed[ip] >> 4) & 15
        fixed[ip] = (ll << 4) | ml
        ip += 1
        if ll == 15:
            length, ip = extra(fixed, ip)
            ll += length
        ip += ll
        op += ll
        if op >= size:
            break
        offset = (fixed[ip] << 8) | fixed[ip + 1]
        fixed[ip], fixed[ip + 1] = offset & 255, offset >> 8
        ip += 2
        if ml == 15:
            length, ip = extra(fixed, ip)
            ml += length
        op += ml + 4
    return lz4.block.decompress(bytes(fixed), size)


CompressionHelper.DECOMPRESSION_MAP[CompressionFlags.LZHAM] = decompress_lz4ak


GROUP = 'charpack'

def bundle(char_id):
    p = ROOT / GROUP / (char_id + '.ab')
    if not p.exists():
        raise SystemExit('bundle not found: ' + str(p))
    return p, UnityPy.load(str(p))


def list_objects(char_id):
    p, env = bundle(char_id)
    print('bundle:', p.name, p.stat().st_size, 'bytes')
    from collections import Counter
    rows = []
    for obj in env.objects:
        t = obj.type.name
        name = ''
        try:
            if t == 'Texture2D':
                d = obj.read()
                name = '%s  %dx%d' % (d.m_Name, d.m_Width, d.m_Height)
            elif t == 'TextAsset':
                name = obj.read().m_Name
            else:
                name = getattr(obj.read(), 'm_Name', '') or ''
        except Exception as e:
            name = '<unreadable: %s>' % type(e).__name__
        rows.append((t, obj.path_id, name))
    print('types:', dict(Counter(r[0] for r in rows)))
    for t, pid, name in rows:
        print('  %-14s %-12s %s' % (t, pid, name))


def export(char_id, out):
    out = Path(out)
    out.mkdir(parents=True, exist_ok=True)
    p, env = bundle(char_id)
    written = []
    for obj in env.objects:
        t = obj.type.name
        try:
            if t == 'TextAsset':
                d = obj.read()
                nm = d.m_Name
                if not nm.endswith(('.txt', '.atlas', '.skel', '.json', '.bytes')):
                    nm += '.txt'
                raw = d.m_Script
                (out / nm).write_bytes(bytes(raw) if isinstance(raw, (bytes, bytearray)) else raw.encode('utf-8', 'surrogateescape'))
                written.append(nm)
            elif t == 'Texture2D':
                d = obj.read()
                nm = d.m_Name + '.png'
                d.image.save(out / nm)
                written.append(nm)
        except Exception as e:
            print('skip', t, getattr(obj, 'path_id', '?'), type(e).__name__, e, file=sys.stderr)
    print(json.dumps({'bundle': p.name, 'out': str(out), 'files': written}, ensure_ascii=False, indent=1))


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--list')
    ap.add_argument('--export')
    ap.add_argument('--out')
    ap.add_argument('--group')
    a = ap.parse_args()
    if a.group:
        GROUP = a.group
    if a.list:
        list_objects(a.list)
    elif a.export:
        export(a.export, a.out or ('.local/ark/' + a.export))
    else:
        ap.print_help()
