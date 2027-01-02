using System;
using System.Collections.Generic;
using UnityEngine;
using UnityEditor;
using AshLan;

// Static ground cover for the tide field. RG is in battlefield space, BA
// is the repeating micro-relief, so neither adds any colliders or draws.
public static class TideMeadowBake
{
    const int N=1024;
    const float S=N/344f;
    const string File="Assets/Resources/AshTide11/MoonGrass.asset";
    public static void Ensure(MapData map)
    {
        var previous=AssetDatabase.LoadAssetAtPath<Texture2D>(File);
        if(previous && Environment.GetEnvironmentVariable("MEADOW_BAKE")!="1")return;
        var data=new Color32[N*N];
        for(int i=0;i<data.Length;i++)data[i]=new Color32(0,0,125,0);

        // Fill the real silhouettes, then use the mip chain to feather the
        // edge. Leave some of the cool bounce in the beds of tall grass.
        var crossings=new List<float>();
        void Mask(AshLan.Point[] points,byte cover)
        {
            if(points==null||points.Length<3)return;
            for(int v=0;v<N;v++)
            {
                crossings.Clear();
                float z=(v+.5f)/S-172;
                for(int i=0,j=points.Length-1;i<points.Length;j=i++)
                {
                    var a=points[i];var b=points[j];
                    if((a.z>z)==(b.z>z))continue;
                    float x=a.x+(z-a.z)*(b.x-a.x)/(b.z-a.z);
                    crossings.Add((x+172)*S-.5f);
                }
                crossings.Sort();
                for(int i=1;i<crossings.Count;i+=2)
                    for(int u=Mathf.Max(0,Mathf.CeilToInt(crossings[i-1]));u<N && u<crossings[i];u++)
                        if(data[v*N+u].r<cover)data[v*N+u].r=cover;
            }
        }
        foreach(var w in map.walls23)Mask(w.points,255);
        foreach(var brush in map.brushes)Mask(brush.points28,192);

        void Foot(MapSite site,float radius)
        {
            float x=(172+site.x)*S-.5f,y=(172+site.z)*S-.5f;
            int reach=Mathf.CeilToInt(radius*S*2.5f);
            for(int j=Mathf.Max(0,(int)y-reach);j<N && j<=y+reach;j++)
            for(int i=Mathf.Max(0,(int)x-reach);i<N && i<=x+reach;i++)
            {
                float dx=(i-x)/(radius*S),dz=(j-y)/(radius*S);
                float shade=Mathf.Exp(-.83f*(dx*dx+dz*dz));
                int k=i+j*N;
                data[k].g=(byte)Mathf.Max(data[k].g,255*shade);
            }
        }
        Foot(map.allyBase,6.2f);Foot(map.enemyBase,6.2f);
        foreach(var t in map.towersA)Foot(t,3.9f);
        foreach(var t in map.towersE)Foot(t,3.9f);

        var rng=new System.Random(72413);
        float R(float lo,float hi)=>lo+(hi-lo)*(float)rng.NextDouble();
        void Dab(float x,float y,float radius,float value,float tip)
        {
            for(int j=(int)y-2;j<=(int)y+2;j++)
            for(int i=(int)x-2;i<=(int)x+2;i++)
            {
                float a=Mathf.Clamp01(radius+.52f-Mathf.Sqrt((i-x)*(i-x)+(j-y)*(j-y)));
                if(a<=0)continue;
                int s=(j&(N-1))*N+(i&(N-1));
                data[s].b=(byte)Mathf.Lerp(data[s].b,value,a*.78f);
                data[s].a=(byte)Mathf.Max(data[s].a,tip*a);
            }
        }
        // Short, curved blades in little tilted fans. The periodic wind field
        // is only a growth direction, not a moving screen-space pattern.
        for(int i=0;i<7050;i++)
        {
            float x=R(0,N),y=R(0,N);
            float wind=.33f*Mathf.Sin(x*12*Mathf.PI/N+1.4f*Mathf.Cos(y*14*Mathf.PI/N))+.11f;
            int count=rng.Next(3,9);
            float h=R(4,13),silk=R(0,1),frost=R(0,1);
            for(int j=0;j<count;j++)
            {
                float lean=j*2f/(count-1)-1;
                float len=h*R(.62f,1.28f),a=R(.43f,1.44f);
                float rx=x+lean*3+R(-1,1),ry=y+R(-2,2);
                float stem=R(122,196)+silk*43;
                float tip=frost>.87f?R(120,255):0;
                for(int k=0;k<=16;k++)
                {
                    float t=k/16f;
                    float u=rx+len*t*(wind+lean*(.24f+t*.58f));
                    float v=ry+len*t*(1-.41f*t*Mathf.Abs(lean));
                    Dab(u,v,a*(1-t*t),Mathf.Lerp(36,stem,Mathf.Sqrt(t)),t>.78f?tip:0);
                }
            }
        }

        var mask=new Texture2D(N,N,TextureFormat.RGBA32,true,true)
            {name="MoonGrass",filterMode=FilterMode.Trilinear,wrapMode=TextureWrapMode.Repeat};
        mask.SetPixels32(data);
        mask.Apply(true,true);
        if(previous)
        {
            EditorUtility.CopySerialized(mask,previous);
            EditorUtility.SetDirty(previous);
            UnityEngine.Object.DestroyImmediate(mask);
        }
        else AssetDatabase.CreateAsset(mask,File);
        AssetDatabase.SaveAssets();
        AssetDatabase.ImportAsset(File,ImportAssetOptions.ForceUpdate|ImportAssetOptions.ForceSynchronousImport);
        Resources.UnloadAsset(AssetDatabase.LoadAssetAtPath<Texture2D>(File));
    }
}
