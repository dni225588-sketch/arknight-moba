"""Extract ten specifically identified playable-Talulah clips to isolated authoring files.

The current audio-data signal table is read from the installed client; original
bundle files are never modified. Signal names establish source-game event
relationships, not the complete timing of this MOBA's adapted skills.
"""
from pathlib import Path
import array
import hashlib
import io
import json
import math
import sys
import wave

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'tools'))
import ark_spine_export as ark

TABLE = '945fa072e7446970f0fea875a7aff19f.bin'
NAMES = {
    'p_atk_xtlfgbw_n', 'p_imp_xtlfgbw_n', 'p_imp_xtlfgbw_h',
    'p_atk_xtlfgbw_d', 'p_imp_xtlfgbw_d', 'p_skill_xtlfgbw_h',
    'p_imp_xtlfgbwfb_h', 'p_skill_xtlfgbw_s',
    'p_atk_xtlfgbwfb_s', 'p_imp_xtlfgbwfb_s',
}
OUT = ROOT / 'art-source' / 'talulah202' / 'audio' / 'operator-native'
sha = lambda b: hashlib.sha256(b).hexdigest()

# Reuse the established flatbuffer reader, overriding only the current table
# filename in memory. Its original source is left untouched.
reader_path = ROOT / 'art-source' / 'jian194' / 'extract_audio.py'
reader = reader_path.read_text(encoding='utf8').replace(
    'c794e3498cab3d9f80c71014c6841157.bin', TABLE)
ctx = {'__file__': str(reader_path), '__name__': 'talulah_audio_reader'}
exec(compile(reader, str(reader_path), 'exec'), ctx)
data = ctx['signals'](ark.ROOT, 'oxi')
records = [r for r in data['records'] if (
    'char_4247_oxi' in r['sourceEvent'] or 'skchr_oxi_' in r['sourceEvent']
    or 'projectile_chr_oxi_' in r['sourceEvent'])]
wanted = {Path(s['path']).name for r in records for s in r['samples']} & NAMES
assert wanted == NAMES, sorted(NAMES - wanted)
OUT.mkdir(parents=True, exist_ok=True)
clips = {}
for bundle in sorted((ark.ROOT / 'audio' / 'sound_beta_2' / 'player').glob('*.ab')):
    env = ark.UnityPy.load(str(bundle))
    bundle_sha = None
    for obj in env.objects:
        if obj.type.name != 'AudioClip':
            continue
        audio = obj.read()
        if audio.m_Name not in wanted:
            continue
        assert audio.m_Name not in clips, 'duplicate clip name'
        samples = audio.samples
        assert len(samples) == 1
        filename, wav = next(iter(samples.items()))
        assert filename.endswith('.wav') and wav[:4] == b'RIFF' and wav[8:12] == b'WAVE'
        w = wave.open(io.BytesIO(wav))
        assert w.getsampwidth() == 2
        values = array.array('h', w.readframes(w.getnframes()))
        if sys.byteorder != 'little':
            values.byteswap()
        rms = math.sqrt(sum(v * v for v in values) / len(values)) / 32768
        peak = max(abs(v) for v in values) / 32768
        assert rms > .0001 and peak > .001, 'decoded audio is silent'
        out = OUT / (audio.m_Name + '.wav')
        if out.exists():
            assert out.read_bytes() == wav, 'refusing to overwrite changed authored audio'
        else:
            out.write_bytes(wav)
        if bundle_sha is None:
            bundle_sha = sha(bundle.read_bytes())
        clips[audio.m_Name] = {
            'file': out.name, 'sha256': sha(wav), 'bytes': len(wav),
            'bundle': str(bundle.relative_to(ark.ROOT)).replace('\\', '/'),
            'bundleSHA256': bundle_sha, 'pathID': str(obj.path_id),
            'nativeChannels': audio.m_Channels, 'nativeRate': audio.m_Frequency,
            'channels': w.getnchannels(), 'rate': w.getframerate(),
            'seconds': w.getnframes() / w.getframerate(), 'rms': rms, 'peak': peak,
            'events': [r['sourceEvent'] for r in records if any(
                Path(s['path']).name == audio.m_Name for s in r['samples'])],
        }
assert set(clips) == wanted, sorted(wanted - set(clips))
manifest = {
    'classification': 'playable Talulah source-game audio event mapping; MOBA timing requires validation',
    'sourceBundle': data['sourceBundle'], 'sourceBundleSHA256': data['sourceBundleSHA256'],
    'sourceAssetSHA256': data['sha256'], 'records': records, 'clips': clips,
    'format': 'UnityPy-decoded PCM WAV; no gain, pitch, timing or channel transform',
}
(OUT / 'manifest.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n', encoding='utf8')
print(json.dumps({'clips': len(clips), 'manifest': str(OUT / 'manifest.json'), 'names': sorted(clips)}, ensure_ascii=False))
