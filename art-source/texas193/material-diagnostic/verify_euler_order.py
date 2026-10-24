"""Independent numerical order check for native Unity Euler animation curves."""
from pathlib import Path
import hashlib, json, math, random

HERE = Path(__file__).resolve().parent
source = HERE.parent / 'mesh-renderers-source.json'
data = json.loads(source.read_text(encoding='utf-8'))

def multiply(a, b):
    x,y,z,w=a; X,Y,Z,W=b
    return [w*X+x*W+y*Z-z*Y, w*Y-x*Z+y*W+z*X, w*Z+x*Y-y*X+z*W, w*W-x*X-y*Y-z*Z]
def axis(i, angle):
    result=[0,0,0,math.cos(angle/2)]; result[i]=math.sin(angle/2); return result
def unity(e):
    x,y,z=map(math.radians,e)
    # Independent axis composition specified by Unity.Mathematics EulerZXY.
    return multiply(axis(1,y),multiply(axis(0,x),axis(2,z)))
def three(e, order):
    x,y,z=[math.radians(n)/2 for n in e]
    c1,c2,c3=math.cos(x),math.cos(y),math.cos(z);s1,s2,s3=math.sin(x),math.sin(y),math.sin(z)
    if order=='YXZ': return [s1*c2*c3+c1*s2*s3,c1*s2*c3-s1*c2*s3,c1*c2*s3-s1*s2*c3,c1*c2*c3+s1*s2*s3]
    if order=='ZXY': return [s1*c2*c3-c1*s2*s3,c1*s2*c3+s1*c2*s3,c1*c2*s3+s1*s2*c3,c1*c2*c3-s1*s2*s3]
    raise AssertionError(order)
def dot(a,b): return sum(x*y for x,y in zip(a,b))
def equal_rotation(a,b): return abs(abs(dot(a,b))-1)<1e-6
def angular_difference(a,b): return math.degrees(2*math.acos(min(1,abs(dot(a,b)))))
def sample(channel,t):
    if channel['kind']=='constant':return channel['value']
    assert channel['kind']=='streamed-cubic'
    previous=channel['keys'][0]
    for row in channel['keys']:
        if row['time']>t:break
        previous=row
    a,b,c,d=previous['coeff'];dt=t-previous['time'];return ((a*dt+b)*dt+c)*dt+d

rng=random.Random(193)
for _ in range(1000):
    angles=[rng.uniform(-720,720) for _ in range(3)]
    assert equal_rotation(unity(angles),three(angles,'YXZ'))
motion=[]
for clip in data['animationClips'].values():
    if 'skill_02' not in clip['name']:continue
    for binding in clip['decoded']['bindings']:
        if binding.get('property')!='localEulerAnglesRaw' or not binding['pathString'].endswith('daoguang_03'):continue
        for time in [0,.06,.1,.2,.3]:
            angles=[sample(ch,time) for ch in binding['channels']]
            correct,incorrect=three(angles,'YXZ'),three(angles,'ZXY')
            assert equal_rotation(unity(angles),correct)
            motion.append({'clip':clip['name'],'path':binding['pathString'],'time':time,'originalEulerDegrees':angles,'unityAxisProduct':unity(angles),'threeYXZ':correct,'threeZXY':incorrect,'incorrectOrderAngularDifferenceDegrees':angular_difference(correct,incorrect)})
assert max(row['incorrectOrderAngularDifferenceDegrees'] for row in motion)>90
result={'passed':True,'checks':1000+len(motion),'sourceSHA256':hashlib.sha256(source.read_bytes()).hexdigest(),'productWrites':False,
        'conclusion':'Unity extrinsic Z then X then Y corresponds to qY*qX*qZ and THREE intrinsic YXZ, not THREE intrinsic ZXY.',
        'primarySources':[{'url':'https://github.com/Unity-Technologies/Unity.Mathematics/blob/master/src/Unity.Mathematics/quaternion.cs#L180','evidence':'EulerZXY uses rotationY multiplied by rotationX multiplied by rotationZ.'},
                          {'url':'https://github.com/mrdoob/three.js/blob/dev/src/math/Quaternion.js#L308','evidence':'Three YXZ expanded quaternion signs match Unity; Three ZXY differs.'},
                          {'url':'https://docs.unity3d.com/ScriptReference/Quaternion.Euler.html','evidence':'Unity describes applied rotations as Z, then X, then Y.'}],
        'actualNativeECurveSamples':motion,'coordinateNote':'This resolves Euler-to-quaternion order in the native hierarchy before any explicit game/world basis adaptation. It does not authorize an additional mirror or axis swap.'}
target=HERE/'euler-order-verification.json';target.write_text(json.dumps(result,indent=2),encoding='utf-8')
print(json.dumps({'passed':True,'checks':result['checks'],'maxWrongOrderErrorDegrees':max(row['incorrectOrderAngularDifferenceDegrees'] for row in motion),'report':str(target)}))
