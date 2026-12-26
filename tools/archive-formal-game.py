"""Archive and verify exactly the files in a frozen game inventory."""
import argparse
import hashlib
import json
import os
from pathlib import Path, PurePosixPath
from tempfile import NamedTemporaryFile
from zipfile import ZIP_DEFLATED, ZipFile


def verify(archive, files):
    with ZipFile(archive) as bundle:
        entries = bundle.namelist()
        if sorted(entries) != sorted('game/' + key for key in files):
            raise ValueError('Archive contents differ from the release inventory')
        for key, row in files.items():
            info = bundle.getinfo('game/' + key)
            with bundle.open(info) as stream:
                digest = hashlib.sha256()
                for block in iter(lambda: stream.read(1024 * 1024), b''):
                    digest.update(block)
            if info.file_size != row['bytes'] or digest.hexdigest() != row['sha256']:
                raise ValueError('Archived file does not match the frozen source: ' + key)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ('game', 'inventory', 'output'):
        parser.add_argument(name, type=Path)
    args = parser.parse_args()
    files = json.loads(args.inventory.read_text(encoding='utf-8-sig'))['files']
    game = args.game.resolve(strict=True)
    if args.output.exists():
        verify(args.output, files)
        return
    args.output.parent.mkdir(parents=True, exist_ok=True)
    with NamedTemporaryFile(dir=args.output.parent, suffix='.partial', delete=False) as tmp:
        staging = Path(tmp.name)
    try:
        with ZipFile(staging, 'w', compression=ZIP_DEFLATED, compresslevel=1) as bundle:
            for key in sorted(files):
                rel = PurePosixPath(key)
                source = game.joinpath(*rel.parts).resolve(strict=True)
                if rel.is_absolute() or '..' in rel.parts or not source.is_relative_to(game):
                    raise ValueError('Unsafe inventory entry: ' + key)
                bundle.write(source, 'game/' + key)
        verify(staging, files)
        # Use an exclusive link so a concurrent release cannot be overwritten.
        try:
            os.link(staging, args.output)
        except FileExistsError:
            verify(args.output, files)
    finally:
        staging.unlink(missing_ok=True)


if __name__ == '__main__':
    main()
