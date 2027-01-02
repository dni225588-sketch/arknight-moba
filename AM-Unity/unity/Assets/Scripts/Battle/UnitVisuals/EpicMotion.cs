#if UNITY_STANDALONE_WIN && !UNITY_EDITOR
using System;
using System.Collections;
using System.Collections.Generic;
using System.IO;
using UnityEngine;

namespace AshLan
{
    public sealed partial class Battlefield
    {
        // The atlas and all mesh tracks are owned by the battlefield. One set per
        // skeleton, not per spawn or element. Other maps keep their original sheets.
        sealed class EpicSet258
        {
            public readonly IdleClip257[] clips=new IdleClip257[8];
            public readonly int[][] groups=new int[8][];
            // A flame or crystal may animate only its tint. Avoid rebuilding the
            // entire index buffer when its geometry and UVs have not changed.
            static bool SameLayout(byte[] data,int a,int b)
            {
                int n=Short257(data,a),m=Short257(data,a+2);
                if(n!=Short257(data,b)||m!=Short257(data,b+2))return false;
                a+=4;b+=4;
                for(int i=0;i<n;i++,a+=8,b+=8)
                    if(Short257(data,a)!=Short257(data,b)||Short257(data,a+2)!=Short257(data,b+2))return false;
                for(int i=0;i<m*2;i++)if(data[a+i]!=data[b+i])return false;
                return true;
            }
            public void Group(int row)
            {
                var track=clips[row];
                var layout=track.layout;
                var geometry=groups[row]=new int[layout.Length];
                for(int i=1;i<layout.Length;i++)
                    geometry[i]=SameLayout(track.bytes,layout[i],layout[i-1])?geometry[i-1]:i;
            }
            public readonly Dictionary<string,Material> skins=new Dictionary<string,Material>(5);
            public void Dispose()
            {
                foreach(var skin in skins.Values)
                    if(skin!=null && skin!=clips[0]?.material){DestroyOwned(skin.mainTexture);DestroyOwned(skin);}
                clips[0]?.Release();
            }
        }
        readonly Dictionary<string,EpicSet258> epics258=new Dictionary<string,EpicSet258>(4);
        static readonly string[] epicArt258={"dragonfire","bossIshar","dragonelectric","bossSui",
            "dragonwater","bossSami","dragonice","dragonearth"};

        internal IEnumerator PrepareEpics258()
        {
            if(!offlinePresentation257 || !MapData.SupportsJungle(artMap))yield break;
            InitEpicFx258();
            foreach(var art in epicArt258)
            {
                // Only stage animations. Do not load a missing fallback sheet ahead of time.
                string key="Neutrals/"+art;
                if(sheets.ContainsKey(key))continue;
                var file=Resources.Load<TextAsset>(key);
                if(file==null)continue;
                var info=JsonUtility.FromJson<Clips>(file.text);
                if(info?.clips?.Length==8)AttachEpic258(key,info.clips,null);
                yield return null;
            }
        }
        bool AttachEpic258(string key,Clip[] info,Sheet target)
        {
            if(!offlinePresentation257 || !key.StartsWith("Neutrals/",StringComparison.Ordinal))return false;
            string name=key.Substring(9);
            if(Array.IndexOf(epicArt258,name)<0)return false;
            string id=name.StartsWith("dragon",StringComparison.Ordinal)?"dragon":name;
            string dir=Path.Combine(Application.streamingAssetsPath,"Epics258");
            if(!epics258.TryGetValue(id,out var set))
            {
                set=new EpicSet258();
                try
                {
                    if(hexSummonMaterial==null)
                    {
                        var shader=Resources.Load<Shader>("Units/HexSummonSprite");
                        if(shader!=null && shader.isSupported)hexSummonMaterial=new Material(shader);
                    }
                    if(hexSummonMaterial==null)throw new InvalidOperationException("sprite material");
                    void Read(int row,string suffix,float duration=0)
                    {
                        var track=set.clips[row]=new IdleClip257();
                        track.Read(Path.Combine(dir,id+suffix+".bin"),duration>0?duration:info[row].duration,hexSummonMaterial,
                            row==0?null:set.clips[0]);
                        set.Group(row);
                    }
                    Read(0,"");
                    if(info[1].name==info[0].name)set.clips[1]=set.clips[0];
                    else Read(1,"-move");
                    Read(2,"-aa");
                    // Even when the same source clip was used, the hand-authored secondary pose differs.
                    Read(3,"-skill");
                    set.clips[5]=set.clips[3];
                    // The transformed multi-target strike uses the original Attack_02.
                    if(id=="bossIshar")set.clips[4]=set.clips[2];
                    else Read(4,"-canon",id=="bossSui"?3.25f:id=="bossSami"?2.45f:1.85f);
                    Read(6,"-die");
                    set.clips[7]=set.clips[0];
                    set.groups[1]=set.groups[1]??set.groups[0];
                    set.groups[3]=set.groups[3]??set.groups[2];
                    if(id=="bossIshar")set.groups[4]=set.groups[2];
                    set.groups[5]=set.groups[3];
                    set.groups[7]=set.groups[0];
                    set.skins.Add(id=="dragon"?"dragonfire":id,set.clips[0].material);
                }
                catch(Exception ex)
                {
                    set.Dispose();set=null;
                    Debug.LogWarning("Epic motion fallback "+id+": "+ex.Message);
                }
                epics258.Add(id,set);
            }
            if(set==null)return false;
            if(!set.skins.TryGetValue(name,out var material))
            {
                Texture2D tex=null;
                try
                {
                    // Same authored flame attachments, different elemental hue.
                    var file=new FileInfo(Path.Combine(dir,name+".bytes"));
                    if(file.Length>4096*1024 || file.Length<24)throw new InvalidDataException("skin size");
                    var bytes=File.ReadAllBytes(file.FullName);
                    if(BitConverter.ToUInt32(bytes,0)!=0x474e5089 || (bytes[16]|bytes[17]|bytes[20]|bytes[21])!=0 ||
                        bytes[18]*256+bytes[19]!=set.clips[0].tex.width || bytes[22]*256+bytes[23]!=set.clips[0].tex.height)
                        throw new InvalidDataException("skin dimensions");
                    tex=new Texture2D(2,2,TextureFormat.RGBA32,true){name=name};
                    if(!tex.LoadImage(bytes,true))throw new InvalidDataException("skin data");
                    tex.wrapMode=TextureWrapMode.Clamp;tex.filterMode=FilterMode.Trilinear;tex.mipMapBias=-.45f;
                    material=new Material(hexSummonMaterial){name=name,mainTexture=tex};
                }
                catch(Exception ex)
                {
                    if(tex!=null)DestroyOwned(tex);
                    Debug.LogWarning("Epic palette fallback "+name+": "+ex.Message);
                }
                set.skins.Add(name,material);
            }
            if(material==null)return false;
            if(target!=null){target.epic258=set;target.columns=1;}
            return true;
        }

        // Continuous monotone time warp through the authored OnAttack key. Matching
        // derivatives on either side of contact avoids a sudden change in velocity.
        internal static float ContactPhase258(float normalized,float contact,float key)
        {
            float p=Mathf.Clamp01(normalized),a=Mathf.Clamp(contact,.01f,.99f);
            float pre=key/a,post=(1-key)/(1-a);
            float tangent=2*pre*post/(pre+post);
            if(p<a)
            {
                float t=p/a;
                return key*t+(pre-tangent)*a*t*t*(1-t);
            }
            else
            {
                float t=(p-a)/(1-a);
                return key+(1-key)*t+(tangent-post)*(1-a)*t*(1-t)*(1-t);
            }
        }
        static float EpicPhase258(Actor a,float phase,float time)
        {
            int row=a.pose.row;
            // Sui and Sami hover when pursuing. Their idle and movement tracks
            // are the same clip. Neither changing path nor being hit rewinds it.
            if(row<=1 && a.sheet.epic258.clips[1]==a.sheet.epic258.clips[0])
                return Mathf.Repeat(time/a.sheet.sourceDurations[0],1);
            var c=a.unit.nativeCast170;
            if(c==null || !c.epic258 || c.duration<=0 || (row!=2 && row!=3))return phase;
            if(!string.IsNullOrEmpty(c.skill258)){
                float contact=c.skill258=="gift"?27f/85:c.skill258=="tide"?.5f:
                    c.skill258=="breath"?1.16f*92/107/3.25f:1.36f/3/2.45f;
                return ContactPhase258(phase,c.hit/c.duration,contact);
            }
            float key=row==2?a.sheet.attackPoint:a.art=="bossSui"?8f/30:
                a.art=="bossSami"?.75f:a.art=="bossIshar"?.5f:29f/60;
            return ContactPhase258(phase,c.hit/c.duration,key);
        }
        static bool EpicFacing258(Actor a,Unit u)
        {
            if(u.nativeCast170!=null && Mathf.Abs(u.nativeCast170.dx)>.03f)return u.nativeCast170.dx<0;
            if(a.unit==null || a.unit.spawnVersion163!=u.spawnVersion163)return u.face<0;
            if(u.alive && u.anim=="move" && Mathf.Abs(u.x-a.unit.x)>.014f)return u.x<a.unit.x;
            return a.image.flipX;
        }
        void ShowEpic258(Actor a,float phase,Color tint,float time)
        {
            var set=a.sheet.epic258;
            var body=a.idle257;
            if(body==null)
            {
                body=a.idle257=new IdleBody257(a,set.clips[0]);
                body.draw.sharedMaterial=set.skins[a.art];
                body.draw.gameObject.name="Epic motion";
                a.image.forceRenderingOff=true;
            }
            int row=a.pose.row;
            if(row==3 && !string.IsNullOrEmpty(a.unit.nativeCast170?.skill258))row=4;
            var clip=set.clips[row];
            body.Switch(clip,1/a.drawnScale);
            bool loop=row<2;
            float sample=phase*(loop?clip.frames:clip.frames-1);
            int i=Mathf.Clamp((int)sample,0,clip.frames-1);
            int next=i+1<clip.frames?i+1:loop?0:i;
            var group=set.groups[row];
            if(group[Short257(clip.bytes,clip.poses[i])]!=group[Short257(clip.bytes,clip.poses[next])])
                SampleIdle257(body,sample-i>=.5f?next:i);
            else SampleIdle257(body,i,next,sample-i,group);
            body.Face(a.image.flipX);
            if(body.order!=a.sortOrder)body.draw.sortingOrder=body.order=a.sortOrder;
            if(!body.tint.Equals(tint))
            {
                body.tint=tint;body.properties.SetColor(TintKey257,tint);
                body.draw.SetPropertyBlock(body.properties);
            }
            // A small, anchored bank on the hovering rigs gives the actual travel
            // vector weight without scaling the skeleton or shifting collision.
            if(set.clips[1]==set.clips[0])
            {
                float speed=a.blendDuration>0 && row==1?1:0;
                float dt=Mathf.Clamp(time-a.epicAt258,0,.1f);
                a.epicAt258=time;
                a.bank258=Mathf.MoveTowards(a.bank258,speed,dt*5);
                float bank=a.bank258*(a.image.flipX?1:-1);
                body.draw.transform.localRotation=Quaternion.Euler(0,0,bank*3.4f);
                body.draw.transform.localPosition=Vector3.up*(.009f*a.bank258*(1-Mathf.Cos(time*8)));
            }
            if(body.draw.enabled!=a.image.enabled)body.draw.enabled=a.image.enabled;
        }
        void ReleaseEpics258()
        {
            foreach(var set in epics258.Values)set?.Dispose();
            epics258.Clear();
        }
    }
}
#endif
