using System;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.Rendering;

namespace AshLan
{
    public sealed partial class Battlefield
    {
        Mesh oreMesh, screeMesh, wallOreMesh, wallScreeMesh;
        Material oreMaterial, screeMaterial;
        GameObject deposits, wallDeposits;
#if UNITY_EDITOR
        public void PreviewRim(bool show) => deposits.SetActive(show);
        public void PreviewWallOre(bool show) => wallDeposits.SetActive(show);
#endif
        void DisposeRim()
        {
            DestroyOwned(oreMesh);
            DestroyOwned(screeMesh);
            DestroyOwned(wallOreMesh);
            DestroyOwned(wallScreeMesh);
            DestroyOwned(oreMaterial);
            DestroyOwned(screeMaterial);
        }

        void BuildRim()
        {
            deposits = new GameObject("潮痕遗迹 / 外围矿脉");
            deposits.transform.SetParent(scene.transform, false);
            var g = new RimBuilder();
            g.Formation(-135, 132.5f, 31, -10, 0, 391);
            g.Formation(130.5f, -136, 31, 12, -4, 805);
            g.Formation(-145, 40, 20, -10, 1, 189);
            g.Formation(-37, 144, 18, 3, 2, 291);
            g.Formation(145, -67, 20, 5, 1, 472);
            g.Formation(36, -147, 16, 10, -4, 361);

            Material CreateMaterial(string name)
            {
                var sh = Resources.Load<Shader>("AshTide11/" + name);
                if (!sh || !sh.isSupported) throw new InvalidOperationException("Missing shader " + name);
                var material = new Material(sh) { name = name, hideFlags = HideFlags.DontSave };
                material.SetTexture("_Vision",fog);
                return material;
            }
            void Mount(GameObject parent, Mesh m, Material material)
            {
                var obj = new GameObject(m.name);
                obj.transform.SetParent(parent.transform, false);
                obj.AddComponent<MeshFilter>().sharedMesh=m;
                var renderer = obj.AddComponent<MeshRenderer>();
                renderer.sharedMaterial=material;
                renderer.shadowCastingMode=ShadowCastingMode.Off;
                renderer.receiveShadows=false;
            }
            oreMesh=g.ore.Finish("RimOre");
            screeMesh=g.foot.Finish("RimScree");
            oreMaterial=CreateMaterial("RimOre");
            screeMaterial=CreateMaterial("RimScree");
            Mount(deposits,oreMesh,oreMaterial);
            Mount(deposits,screeMesh,screeMaterial);

            // Wall centres are in the same projected coordinates as the collision map.
            // Each offset follows the local ridgeline, independent of team vision.
            wallDeposits=new GameObject("潮痕遗迹 / 野区墙顶矿脉");
            wallDeposits.transform.SetParent(scene.transform,false);
            var w=new RimBuilder(true);
            // West and east jungle
            w.Outcrop(-61.6f,9.6f,7.2f,-1.4f,118);
            w.Outcrop(63.1f,-7.4f,7.2f,1.5f,333);
            w.Outcrop(-92.7f,27.4f,6.1f,1.7f,537);
            w.Outcrop(89.7f,-21.7f,6.1f,-1.8f,269);
            w.Outcrop(-78.6f,-35.7f,6.7f,1.6f,415);
            w.Outcrop(66.4f,42.2f,6.7f,-1.7f,752);
            w.Outcrop(-66.9f,-10.3f,5.15f,-1.35f,116);
            w.Outcrop(63,13.6f,5.15f,1.2f,877);
            // North and south jungle
            w.Outcrop(-17.6f,64.5f,7.8f,1.2f,444);
            w.Outcrop(14.2f,-58.7f,7.5f,1.45f,753);
            w.Outcrop(-31.3f,89.7f,6.9f,-2.45f,724);
            w.Outcrop(31.1f,-86.4f,6.9f,2.6f,353);
            w.Outcrop(9.4f,32.1f,5.4f,1.6f,233);
            w.Outcrop(-10.2f,-29.6f,5.4f,-1.65f,402);
            // River and pits
            w.Outcrop(-63.8f,68.9f,8.75f,-2.9f,391);
            w.Outcrop(63.1f,-69.5f,8.75f,2.9f,805);
            w.Outcrop(-36.5f,4.8f,7.1f,-2.15f,753);
            w.Outcrop(31.4f,.8f,7.1f,2.25f,472);
            wallOreMesh=w.ore.Finish("JungleOre");
            wallScreeMesh=w.foot.Finish("JungleScree");
            Mount(wallDeposits,wallOreMesh,oreMaterial);
            Mount(wallDeposits,wallScreeMesh,screeMaterial);
        }

        sealed class RimBuilder
        {
            public sealed class Batch
            {
                readonly List<Vector3> pos=new List<Vector3>();
                readonly List<Vector4> st=new List<Vector4>();
                public void Tri(Vector3 a,Vector3 b,Vector3 c,Vector4 sa,Vector4 sb,Vector4 sc)
                {
                    pos.Add(a);pos.Add(b);pos.Add(c);
                    st.Add(sa);st.Add(sb);st.Add(sc);
                }
                public Mesh Finish(string n)
                {
                    var mesh=new Mesh {name=n,hideFlags=HideFlags.DontSave};
                    if(pos.Count>=65535)mesh.indexFormat=IndexFormat.UInt32;
                    var ix=new int[pos.Count];
                    for(int i=0;i<ix.Length;i++)ix[i]=i;
                    mesh.SetVertices(pos);
                    mesh.SetUVs(0,st);
                    mesh.SetTriangles(ix,0);
                    mesh.RecalculateNormals();
                    mesh.RecalculateBounds();
                    return mesh;
                }
            }
            public readonly Batch ore=new Batch(), foot=new Batch();
            readonly bool small;
            public RimBuilder(bool small=false) { this.small=small; }
            System.Random random;
            float R(float min,float max)=>Mathf.Lerp(min,max,(float)random.NextDouble());
            static Vector3 Dir(float angle)=>new Vector3(Mathf.Cos(angle),0,Mathf.Sin(angle));

            // Lopsided, split terminations. The circumferential coordinate tracks
            // each longitudinal edge so its veins stay attached to the facets.
            void Blade(Vector3 basePoint, Vector3 axis, float radius, float heat, bool stone=false)
            {
                int n=stone?5:random.Next(5,8);
                var u=Vector3.Cross(axis.normalized,Vector3.forward).normalized;
                var v=Vector3.Cross(u,axis.normalized).normalized;
                float phi=R(0,6.28f),seed=R(1,197), ratio=R(.58f,.92f);
                var tip=basePoint+axis;
                var footRing=new Vector3[n];
                var breakRing=new Vector3[n];
                var endRing=new Vector3[n];
                var k=new float[n];
                var h=new float[n];
                for(int i=0;i<n;i++)
                {
                    float angle=phi+6.283185f*(i+R(-.16f,.16f))/n;
                    var off=(u*Mathf.Cos(angle)+v*(Mathf.Sin(angle)*ratio))*radius*R(.83f,1.23f);
                    k[i]=stone?R(.17f,.37f):R(.12f,.4f);
                    h[i]=stone?R(.42f,.79f):R(.66f,.81f)+.117f*Mathf.Sin(angle+phi);
                    footRing[i]=basePoint-axis*.15f+off*R(.93f,1.24f)-Vector3.up*(.52f*radius);
                    breakRing[i]=basePoint+axis*k[i]+off*R(.90f,1.08f);
                    endRing[i]=basePoint+axis*h[i]+off*(stone?R(.52f,.89f):R(.42f,.81f));
                }
                Vector4 UV(float x,float y)=>new Vector4(x,y,small?-seed:seed,stone?-1f:heat);
                for(int i=0;i<n;i++)
                {
                    int j=(i+1)%n;
                    void Strip(Vector3 a,Vector3 b,Vector3 c,Vector3 d,float ta,float tb,float tc,float td)
                    {
                        ore.Tri(a,b,c,UV(i,ta),UV(i+1,tb),UV(i+1,tc));
                        ore.Tri(a,c,d,UV(i,ta),UV(i+1,tc),UV(i,td));
                    }
                    Strip(footRing[i],footRing[j],breakRing[j],breakRing[i],-.15f,-.15f,k[j],k[i]);
                    Strip(breakRing[i],breakRing[j],endRing[j],endRing[i],k[i],k[j],h[j],h[i]);
                    ore.Tri(endRing[i],endRing[j],tip,UV(i,h[i]),UV(i+1,h[j]),UV(i+.5f,1));
                }
            }

            // A feathered footprint on the projected terrain. No nav, physics or
            // gameplay components are added to either of the two draw batches.
            void Footprint(Vector3 center,float radius,float opacity)
            {
                Vector4 uv(float t)=>new Vector4(Mathf.Cos(t),Mathf.Sin(t),opacity,radius);
                Vector3 point(float t)=>center+Vector3.Scale(Dir(t),new Vector3(radius,0,radius*.87f));
                for(int i=0;i<24;i++)
                {
                    float a=i*Mathf.PI/12,b=(i+1)*Mathf.PI/12;
                    foot.Tri(center,point(a),point(b),new Vector4(0,0,opacity,radius),uv(a),uv(b));
                }
            }

            public void Outcrop(float x,float z,float height,float lean,int seed)
            {
                random=new System.Random(seed);
                float s=height/7f,sign=Mathf.Sign(lean);
                // Centre the projected silhouette on the mossy cap at 56 degrees.
                var basePoint=new Vector3(x-lean*.23f,0,z-height*.216f);
                Footprint(basePoint+new Vector3(.34f,0,.32f)*s,3.58f*s,.80f);
                Blade(basePoint,new Vector3(lean,height,.18f*s),1.22f*s,.98f);
                void Chip(float u,float v,float dx,float h,float dz,float size,float warmth)
                {
                    var p=basePoint+new Vector3(u*sign,0,v)*s;
                    Blade(p,new Vector3(dx*sign,h,dz)*s,size*s,warmth);
                }
                Chip(-.59f,.1f,R(-1.8f,-.96f),R(3.1f,5.1f),.63f,.83f,.77f);
                Chip(.61f,.28f,R(2.06f,2.62f),R(2.0f,3.78f),.22f,.77f,.59f);
                Chip(.14f,-.38f,.15f,R(2.2f,3.8f),-.51f,.69f,.85f);
                Chip(-.85f,-.27f,-1.29f,1.61f,.23f,.48f,.44f);
                for(int i=0;i<6;i++)
                {
                    var d=Dir(R(0,6.28f));
                    Blade(basePoint+d*s*R(.68f,1.46f),(d*R(.23f,.91f)+Vector3.up*R(.91f,2.34f))*s,
                          R(.23f,.43f)*s,R(.21f,.9f));
                }
                for(int i=0;i<18;i++)
                {
                    var d=Dir(R(0,6.28f));
                    var p=basePoint+Vector3.Scale(d,new Vector3(1.35f,0,.78f))*R(.64f,1.8f)*s;
                    float b=R(.12f,.46f)*s;
                    Footprint(p,b*1.9f,.57f);
                    Blade(p,(d*.42f+Vector3.up*R(.76f,1.89f))*b,b,0,true);
                }
            }

            public void Formation(float x,float z,float height,float dx,float dz,int seed)
            {
                random=new System.Random(seed);
                var p=new Vector3(x,0,z);
                float s=height/31f,sign=Mathf.Sign(dx);
                Footprint(p+new Vector3(.7f,0,1)*s,13.8f*s,.91f);
                void Pike(float ox,float oz,float lean,float y,float depth,float width,float hot)
                {
                    Blade(p+new Vector3(ox*sign,0,oz)*s,new Vector3(lean*sign,y,depth)*s,width*s,hot);
                }
                Blade(p,new Vector3(dx,height,dz),4.36f*s,.96f);
                float span=seed==805?17.6f:seed==361?9:seed==189?13:15.3f;
                Pike(2.2f,1.4f,span,seed==391?10.4f:7.6f,3.8f,2.62f,.44f);
                float rise=R(12,18);
                if(seed==805)rise=18;
                if(seed==189)rise=22;
                Pike(-2.2f,1.3f,seed==805?-2.1f:-4.1f,rise,z<0?-8.5f:3.2f,2.78f,.66f);
                Pike(-1.2f,-1.3f,seed==805?-3.2f:1.4f,12.8f,-3.2f,2.37f,.81f);
                Pike(2.3f,-1.6f,9.4f,9,-4.1f,2.23f,.57f);
                Pike(1.1f,2.6f,seed==805?5:2.3f,seed==805?21.4f:17,seed==805?-1:4.3f,1.8f,.25f);
                Pike(-3.5f,-1.8f,-3.1f,7,-.7f,1.53f,.74f);
                for(int i=0;i<15;i++)
                {
                    var d=Dir(R(0,6.28f));
                    var a=(d*R(1.1f,5)+Vector3.up*R(3.1f,10.6f)+Vector3.right*sign*1.9f)*s;
                    Blade(p+d*R(1.8f,5.4f)*s,a,R(.42f,1.35f)*s,R(.25f,.91f));
                }
                for(int i=0;i<87;i++)
                {
                    var d=Dir(R(0,6.28f));
                    float r=R(2.8f,9.65f);
                    float b=R(.42f,2.14f)*Mathf.Lerp(1.34f,.12f,Mathf.InverseLerp(3.7f,9.65f,r));
                    var q=p+d*r*s;
                    Footprint(q,b*1.93f*s,.53f);
                    Blade(q,(d*R(.0f,.62f)+Vector3.up*R(.50f,1.58f))*b*s,b*s,0,true);
                }
                for(int i=0;i<21;i++)
                {
                    var d=Dir(R(0,6.28f));
                    float r=R(4.7f,7.8f);
                    float k=(10-r)*R(.13f,.37f);
                    var a=(d*R(.5f,2.1f)+Vector3.up*R(1.9f,4.6f))*k*s;
                    Blade(p+d*r*s,a,R(.41f,.89f)*k*s,R(.1f,.91f));
                }
            }
        }
    }
}
