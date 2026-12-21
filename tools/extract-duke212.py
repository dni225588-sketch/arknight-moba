"""Expand only the checked top-level PC launcher and notes into the release staging area."""
import hashlib
import json
import re
import sys
import zipfile
from pathlib import Path, PurePosixPath

archive, dst = map(Path, sys.argv[1:3])
name = '灰烬交汇_v2.1.2_PC'
if archive.name != name+'.zip' or dst.name != name:
    raise ValueError('unexpected release path')
dst.mkdir(exist_ok=True)
entries = {}
with zipfile.ZipFile(archive) as z:
    for entry in z.infolist():
        key = PurePosixPath(entry.filename.replace('\\','/'))
        if entry.is_dir():
            continue
        if len(key.parts)>2 or (len(key.parts)==2 and key.parts[0]!=name) or not re.fullmatch(r'[\w.\- ·（）()]+', key.name) or key.suffix.lower() not in {'.txt','.exe','.md'} or key.name in entries:
            raise ValueError(entry.filename)
        output = dst / key.name
        if output.resolve().parent != dst.resolve():
            raise ValueError('unsafe output path')
        digest = hashlib.sha256()
        with z.open(entry) as source, output.open('rb' if output.exists() else 'xb') as out:
            while chunk := source.read(2**20):
                digest.update(chunk)
                if out.writable():
                    out.write(chunk)
                elif out.read(len(chunk)) != chunk:
                    raise ValueError('existing executable differs')
        if output.stat().st_size!=entry.file_size:
            raise ValueError(key.name)
        entries[key.name]=digest.hexdigest()
if sum(k.endswith('.exe') for k in entries)!=1:
    raise ValueError('launcher not found')
print(json.dumps(entries))
