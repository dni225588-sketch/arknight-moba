"""OP250. Run after media.py: py -3 -B tools/op250/media-audio.py <arknights_skill_sfx_4ops.zip>."""
from hashlib import sha256
import io
import json
from pathlib import Path
import re
import sys
import wave
from zipfile import ZipFile

OUT = Path(__file__).resolve().parents[2] / 'art-source/op250'
ASSETS = OUT / 'game/assets'
ARCHIVE_SHA256 = '8af89ea3fd412a0627e1706ac4ef35e0dfc2a23bd557f101000571d0517cd01e'
COUNTS = dict(qiubai=13, hellagur=7, chongyue=11, crownslayer=11)


def digest(data):
    return sha256(data).hexdigest()


def dump(filename, obj):
    (OUT / filename).write_text(json.dumps(obj, ensure_ascii=False, indent=2)+'\n',
                                encoding='utf8', newline='\n')


def main(source):
    archive = source.read_bytes()
    if digest(archive) != ARCHIVE_SHA256:
        raise ValueError('Source digest mismatch: '+source.name)
    meta = json.loads((OUT/'metadata.json').read_bytes())
    manifest = json.loads((OUT/'manifest.json').read_bytes())
    files, refs = {}, {}
    audit = {'archive': source.name, 'sha256': ARCHIVE_SHA256, 'bytes': len(archive),
             'transform': 'Original WAV bytes. Identical files share a single URL.',
             'sources': {}, 'heroes': {}, 'files': refs}
    with ZipFile(io.BytesIO(archive)) as z:
        names = set(z.namelist())
        assert len(names) == len(z.infolist())
        for name in sorted(names):
            if not name.endswith('.wav'):
                audit['sources'][name] = digest(z.read(name))
        index = json.loads(z.read('manifest.json'))
        assert index['total_wavs'] == sum(COUNTS.values())
        assert set(index['operators']) == set(COUNTS)
        expected = set()
        for hero, count in COUNTS.items():
            row = meta['heroes'][hero]
            data = json.loads(z.read(hero+'/events.json'))
            assert index['operators'][hero] == data
            assert data['slug'] == hero and data['character_id'] == row['charId']
            assert len(data['clips']) == count
            clips = {}
            for item in data['clips']:
                clip = item['clip']
                assert re.fullmatch('[a-z0-9_]+', clip) and clip not in clips
                assert item['wav'] == clip + '.wav'
                member = hero + '/' + item['wav']
                expected.add(member)
                raw = z.read(member)
                sha = digest(raw)
                key = sha + '.wav'
                with wave.open(io.BytesIO(raw), 'rb') as f:
                    channels, width, rate, frames, enc, _ = f.getparams()
                    assert channels in (1, 2) and width == 2 and rate in (44100, 48000)
                    assert frames > 0 and enc == 'NONE'
                    pcm = f.readframes(frames)
                    assert len(pcm) == frames * channels * width and any(pcm)
                assert files.setdefault(key, raw) == raw
                entry = {'mime': 'audio/wav', 'bytes': len(raw), 'sha256': sha}
                assert manifest.setdefault(key, entry) == entry
                info = refs.setdefault(key, {**entry, 'channels': channels, 'sampleRate': rate,
                                             'frames': frames, 'seconds': frames/rate, 'sources': []})
                info['sources'].append({'member': member, 'bundle': item['source_bundle']})
                clips[clip] = 'assets/' + key
            for event in data['events']:
                assert event['clip'] in clips and event['wav'] == event['clip'] + '.wav'
            row['sfx'] = clips
            audit['heroes'][hero] = {'charId': row['charId'], 'sfx': clips, 'events': data['events']}
        assert expected == {n for n in names if n.endswith('.wav')}
        assert len(files) == 38
    assert {p.name for p in ASSETS.iterdir()} | set(files) == set(manifest)
    for key, raw in files.items():
        dest = ASSETS/key
        if not dest.exists():
            dest.write_bytes(raw)
        if dest.read_bytes() != raw:
            raise ValueError('Content-address collision: '+key)
    audit.update(clipCount=len(expected), uniqueFiles=len(files), uniqueBytes=sum(map(len,files.values())))
    dump('sfx.json', audit)
    dump('manifest.json', manifest)
    dump('metadata.json', meta)
    print('Imported', len(expected), 'WAVs as', len(files), 'assets,', audit['uniqueBytes'], 'bytes')


if __name__ == '__main__':
    main(Path(sys.argv[1]))
