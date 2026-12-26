"""REL252-04. Check every game and maintenance file, then resume from the standalone ZIP."""
import hashlib
import json
import os
from pathlib import Path, PurePosixPath
import subprocess
import sys
from tempfile import TemporaryDirectory, NamedTemporaryFile
from zipfile import ZipFile, ZIP_DEFLATED

root = Path(__file__).resolve().parents[2]
game, inventory, maintenance, output, node = map(Path, sys.argv[1:])
game = game.resolve(strict=True)
files = {}


def include(base, name, row, prefix=''):
    rel = PurePosixPath(name)
    if (rel.is_absolute() or '..' in rel.parts or '\\' in name or ':' in name
            or str(rel) != name or (prefix + name) in files):
        raise ValueError('Unexpected archive entry ' + name)
    source = base.joinpath(*rel.parts).resolve(strict=True)
    if not source.is_relative_to(base) or not source.is_file():
        raise ValueError('Invalid source path ' + name)
    files[prefix + name] = (source, row)


for key, row in json.loads(inventory.read_text(encoding='utf-8-sig'))['files'].items():
    include(game, key, row, 'game/')
index = json.loads(maintenance.read_text(encoding='utf-8-sig'))
for key, row in index['files'].items():
    include(root, key, row)
files['maintenance-files.json'] = (maintenance, dict(bytes=maintenance.stat().st_size,
                                                     sha256=hashlib.sha256(maintenance.read_bytes()).hexdigest()))


def verify(archive):
    # Only open known entries and write them as ordinary files to a private tree.
    with TemporaryDirectory(dir=output.parent, prefix='source-check-') as temp, ZipFile(archive) as z:
        if sorted(z.namelist()) != sorted(files):
            raise ValueError('Source ZIP entries differ from the two inventories')
        for key, (_, spec) in files.items():
            info = z.getinfo(key)
            dest = Path(temp) / key
            dest.parent.mkdir(parents=True, exist_ok=True)
            digest = hashlib.sha256()
            with z.open(info) as src, dest.open('xb') as target:
                for chunk in iter(lambda: src.read(1024 * 1024), b''):
                    digest.update(chunk)
                    target.write(chunk)
            if info.file_size != spec['bytes'] or digest.hexdigest() != spec['sha256']:
                raise ValueError('Source ZIP file mismatch ' + key)
        # All verification code below has already been matched to the original, hashed inputs.
        for action in ('check', 'resume'):
            result = subprocess.check_output([str(node), 'tools/workflow.cjs', action], cwd=temp)
            report = json.loads(result)
            if not report['passed'] or report['candidate'] != index['version'] or report['task']['id'] != 'REL252':
                raise ValueError('Cannot resume release snapshot')


output.parent.mkdir(parents=True, exist_ok=True)
if output.exists():
    verify(output)
else:
    with NamedTemporaryFile(dir=output.parent, suffix='.partial', delete=False) as tmp:
        staging = Path(tmp.name)
    try:
        with ZipFile(staging, 'w', compression=ZIP_DEFLATED, compresslevel=1) as bundle:
            for key in sorted(files):
                bundle.write(files[key][0], key)
        verify(staging)
        try:
            os.link(staging, output)
        except FileExistsError:
            verify(output)
    finally:
        staging.unlink(missing_ok=True)
