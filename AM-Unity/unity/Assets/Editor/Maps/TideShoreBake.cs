using UnityEditor;
using UnityEngine;

// Compute the metres to the painted waterline once, in the Editor. Sampling the
// main surface in every pixel would also pick up the practice-only inlays.
public static class TideShoreBake
{
    const int N=1536;
    const float extent=232;
    const string path="Assets/Resources/AshTide11/Waterline.asset";
    public static void Ensure()
    {
        if(!AssetDatabase.LoadAssetAtPath<Texture2D>(path)) Bake();
    }
    [MenuItem("Tools/Tide/Bake waterline")]
    public static void Bake()
    {
        var src=Resources.Load<Texture2D>("AshTide11/Surface");
        var temp=RenderTexture.GetTemporary(N,N,0,RenderTextureFormat.ARGB32);
        var saved=RenderTexture.active;
        var data=new Texture2D(N,N,TextureFormat.RGBA32,false,true);
        try {
            float span=extent/344;
            Graphics.Blit(src,temp,Vector2.one*span,Vector2.one*((1-span)*.5f));
            RenderTexture.active=temp;
            data.ReadPixels(new Rect(0,0,N,N),0,0,false);
        } finally {RenderTexture.active=saved;RenderTexture.ReleaseTemporary(temp);}
        Color32[] p=data.GetPixels32();
        Object.DestroyImmediate(data);
        var test=new bool[N*N];
        var sea=new bool[N*N];
        var dist=new float[N*N];
        var pixels=new byte[N*N];
        const float root2=1.414214f;
        for(int i=0;i<p.Length;i++)
        {
            int x=i%N,z=i/N;
            var c=p[i];
            test[i]=Mathf.Abs(x+z-N)<330 && Mathf.Abs(x-z)>86 &&
                c.b-c.r>28 && c.g-c.r>17 && c.b+5>c.g;
        }
        // Eliminate pinholes from foam, leaves and the painted ripple highlights.
        int water=0;
        for(int y=2;y<N-2;y++)
        for(int x=2;x<N-2;x++)
        {
            int i=y*N+x,k=0;
            for(int row=-2;row<=2;row++)
            for(int col=-2;col<=2;col++) if(test[i+row*N+col]) k++;
            sea[i]=k>=12;
            if(sea[i])water++;
        }
        for(int i=0;i<p.Length;i++) dist[i]=200;
        for(int y=1;y<N-1;y++)
        for(int x=1;x<N-1;x++)
        {
            int i=y*N+x;
            if(sea[i]!=sea[i+1]||sea[i]!=sea[i-1]||sea[i]!=sea[i+N]||sea[i]!=sea[i-N])dist[i]=.5f;
            else dist[i]=Mathf.Min(Mathf.Min(dist[i-1],dist[i-N])+1,Mathf.Min(dist[i-N-1],dist[i-N+1])+root2);
        }
        for(int y=N-2;y>0;y--)
        for(int x=N-2;x>0;x--)
        {
            int i=y*N+x;
            dist[i]=Mathf.Min(dist[i],Mathf.Min(Mathf.Min(dist[i+1],dist[i+N])+1,Mathf.Min(dist[i+N-1],dist[i+N+1])+root2));
            pixels[i]=(byte)Mathf.Clamp(Mathf.RoundToInt(80+dist[i]*(sea[i]?1:-1)*extent/N*10),0,255);
        }
        var result=new Texture2D(N,N,TextureFormat.R8,true,true){name="Waterline",filterMode=FilterMode.Trilinear,wrapMode=TextureWrapMode.Clamp};
        result.SetPixelData(pixels,0);
        result.Apply(true,false);
        var prev=AssetDatabase.LoadAssetAtPath<Texture2D>(path);
        if(prev){EditorUtility.CopySerialized(result,prev);Object.DestroyImmediate(result);EditorUtility.SetDirty(prev);}
        else AssetDatabase.CreateAsset(result,path);
        AssetDatabase.SaveAssets();
        Debug.Log("NIGHT_WATER m2="+(water*extent*extent/N/N));
    }
}
