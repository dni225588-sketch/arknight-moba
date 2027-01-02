using System;
using System.IO;
using System.Linq;
using UnityEngine;
using UnityEditor.SceneManagement;
using AshLan;

public static class JungleSitesSmoke
{
    public static void Run()
    {
        if(!Application.isBatchMode)throw new InvalidOperationException("Use batch mode");
        string dir=Environment.GetEnvironmentVariable("RIM_PATH");
        if(string.IsNullOrEmpty(dir))dir=Path.Combine(Application.temporaryCachePath,"JungleSitesSmoke");
        Directory.CreateDirectory(dir);
        bool high=Environment.GetEnvironmentVariable("RIM_HIGH")=="1";
        foreach(string id in new[]{"ash-tide-11","sanctuary-forest-185"})
        {
            bool tide=id=="ash-tide-11";
            Color32[][] reference=new Color32[14][];
            int originalCount=0;
            foreach(bool training in new[]{true,false})
            {
                EditorSceneManager.NewScene(NewSceneSetup.EmptyScene,NewSceneMode.Single);
                var cam=new GameObject("Site test").AddComponent<Camera>();
                cam.enabled=false;
                using(var match=new EmbeddedMatch())
                {
                    var map=match.Begin(new MatchOptions{map=id,training=training,grandSanctuary=true,team="A",hero="chen"});
                    match.Step(1);
                    var v=JsonUtility.FromJson<Snapshot>(match.TeamView(""));
                    v.vision=null;
                    Debug.Log("SITES_MODE "+id+" training="+training+" layout="+map.unityJungle+" count="+map.camps.Length+" controls="+(v.training176?.controls!=null));
                    if(map.id!=id || map.camps.Length!=12 || map.objectives.Length!=2)throw new Exception("Wrong site count");
                    using(var field=new Battlefield(cam,map,Texture2D.whiteTexture,training))
                    {
                        field.Sync(v,"A","local");
                        var floor=GameObject.Find("Training inlays");
                        if((floor!=null)!=(training && tide))throw new Exception("Unexpected training layer");
                        if(!tide)
                        {
                            var source=GameObject.Find("Inlay-Boss-Sanctums").GetComponent<MeshFilter>().sharedMesh;
                            int count=source.triangles.Length;
                            if(training)originalCount=count;
                            Debug.Log("SITES_INLAY indices="+count+" removed="+(originalCount-count));
                            if(!training && (originalCount-count!=19056 || count!=24837))
                                throw new InvalidDataException("Unexpected sanctuary tile removal");
                        }
                        Color32[] Shot(string key,float x,float z,float size,int w,int h)
                        {
                            var rt=RenderTexture.GetTemporary(w,h,24,RenderTextureFormat.ARGB32,RenderTextureReadWrite.Default,4);
                            var image=new Texture2D(w,h,TextureFormat.RGB24,false);
                            var old=RenderTexture.active;
                            try
                            {
                                cam.targetTexture=rt;
                                cam.orthographic=true;
                                cam.orthographicSize=size;
                                cam.transform.rotation=Quaternion.Euler(56,0,0);
                                cam.transform.position=new Vector3(x,0,z)-cam.transform.forward*270;
                                cam.nearClipPlane=.1f;cam.farClipPlane=600;
                                cam.rect=new Rect(0,0,1,1);
                                cam.aspect=(float)w/h;
                                cam.allowMSAA=true;
                                cam.Render();
                                RenderTexture.active=rt;
                                image.ReadPixels(new Rect(0,0,w,h),0,0,false);
                                image.Apply(false,false);
                                if(key==null)return image.GetPixels32();
                                File.WriteAllBytes(Path.Combine(dir,key+(training?"-before.jpg":"-after.jpg")),image.EncodeToJPG(96));
                                return null;
                            }
                            finally
                            {
                                RenderTexture.active=old;cam.targetTexture=null;
                                RenderTexture.ReleaseTemporary(rt);UnityEngine.Object.DestroyImmediate(image);
                            }
                        }
                        var sites=map.camps.Concat(map.objectives).ToArray();
                        for(int i=0;i<sites.Length;i++)
                        {
                            var s=sites[i];
                            var pixels=Shot(null,s.x,s.z,i<12?8:14,160,160);
                            if(training){reference[i]=pixels;continue;}
                            int changed=0;
                            for(int j=0;j<pixels.Length;j++)
                            {
                                var a=reference[i][j];var b=pixels[j];
                                if(Math.Abs(a.r-b.r)+Math.Abs(a.g-b.g)+Math.Abs(a.b-b.b)>35)changed++;
                            }
                            Debug.Log("SITES_DELTA "+id+" "+i+" "+(s.epic163??s.kind)+" "+s.x+","+s.z+" pixels="+changed);
                            if(changed<100)throw new InvalidDataException("SITES_MISS "+id+" site "+i);
                        }
                        void View(string key,float x,float z,float size)
                            =>Shot(key,x,z,size,high?2160:960,high?1215:540);
                        if(tide)
                        {
                            View("west",-69,-6,24);
                            View("east",67,10,24);
                            View("north",-12,65,32.6f);
                            View("south",10,-62,32.8f);
                            View("pit",-54,59,21);
                            View("dragon",54,-58,21);
                            Shot("overview",0,0,135,high?3600:1200,high?3000:1000);
                        }
                        else
                        {
                            View("court",sites[0].x,sites[0].z,23);
                            View("dais",sites[12].x,sites[12].z,21);
                        }
                        if(!training)
                        {
                            match.Step(1550);
                            var live=JsonUtility.FromJson<Snapshot>(match.TeamView(""));
                            live.vision=null;
                            field.Sync(live,"A","local");
                            var spawned=live.units.Where(u=>u.alive && u.neutral163).ToArray();
                            Debug.Log("SITES_LIVE "+id+" seconds="+live.time+" neutral="+spawned.Length);
                            if(spawned.Length==0)throw new InvalidDataException("No active camps "+id);
                            var liveSite=spawned.FirstOrDefault(u=>u.camp=="blue")??spawned[0];
                            View(tide?"tideLive":"courtLive",liveSite.x,liveSite.z,21);
                        }
                    }
                }
            }
        }
        Debug.Log("SITES_CAPTURE_DONE");
    }
}
