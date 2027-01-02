using System;
using AshLan;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.Rendering;
using Object=UnityEngine.Object;

// Run with -batchmode -executeMethod ArenaAtmosphereSmoke.Run and a graphics device.
public static class ArenaAtmosphereSmoke
{
    public static void Run()
    {
        if(!Application.isBatchMode || SystemInfo.graphicsDeviceType==GraphicsDeviceType.Null)
            throw new InvalidOperationException("This check renders frames in an isolated batch scene.");
        Check("prts-duel149h",false);
        Check(MapData.TideId,false);
        Check("sanctuary-forest-185",true);
        Check("sanctuary-forest-185",false);
    }

    static void Check(string id,bool grand)
    {
        EditorSceneManager.NewScene(NewSceneSetup.EmptyScene,NewSceneMode.Single);
        using var match=new EmbeddedMatch();
        var map=match.Begin(new MatchOptions{map=id,grandSanctuary=grand,training=true});
        var camera=new GameObject("Map test").AddComponent<Camera>();
        camera.enabled=false;
        camera.farClipPlane=1200;
        camera.aspect=16f/9;
        void Require(bool ok,string message)
        {
            if(!ok)throw new InvalidOperationException(id+" layout "+map.unityJungle+" "+message);
        }

        Mesh mesh;
        Material particles,ground;
        using(var field=new Battlefield(camera,map,Texture2D.whiteTexture))
        {
            void Show(float time,WorldEffect[] vision=null)
            {
                field.Sync(new Snapshot{time=time,units=Array.Empty<Unit>(),vision=vision},"A","observer");
                camera.orthographicSize=28;
                camera.transform.position=-camera.transform.forward*340;
            }
            Show(2.75f);
            if(id==MapData.TideId)
            {
                var coast=GameObject.Find("Battlefield/Night coast");
                Require(coast && coast.GetComponentsInChildren<Collider>(true).Length==0,
                    "coastal props altered collision geometry");
                ground=Array.Find(Object.FindObjectsOfType<MeshRenderer>(),
                    r=>r.sharedMaterial && r.sharedMaterial.shader.name=="Ash/Tide Field")?.sharedMaterial;
                Require(ground && ground.shader.isSupported && ground.GetFloat("_Night")==1 &&
                    ground.GetTexture("_MoonGrass") && ground.GetTexture("_Waterline"),"missing night terrain");
                foreach(var mr in coast.GetComponentsInChildren<MeshRenderer>())
                    Require(mr.sharedMaterial.shader.isSupported,"unsupported "+mr.name);
                var tide=Pixels(camera);
                Show(7);
                Require(Different(tide,Pixels(camera))>1000,"static tide");
                Show(2.75f);
                Require(Different(tide,Pixels(camera))==0,"tide failed to rewind");
                Debug.Log("MAP_FX_PASS "+id);
                return;
            }
            var layer=GameObject.Find("Battlefield/Map atmosphere");
            Require(layer && !layer.GetComponent<Collider>(),"missing or pickable particle layer");
            var renderer=layer.GetComponent<MeshRenderer>();
            mesh=layer.GetComponent<MeshFilter>().sharedMesh;
            Require(mesh.vertexCount>0 && mesh.vertexCount<=8192 && mesh.subMeshCount==1,"particle budget");
            Require(renderer.sortingOrder<-18000 && renderer.shadowCastingMode==ShadowCastingMode.Off,"particle order");
            particles=renderer.sharedMaterial;
            var relief=Object.FindObjectOfType<ArenaRelief>();
            ground=relief ? relief.tiles[0].GetComponent<MeshRenderer>().sharedMaterial
                : Object.FindObjectOfType<ArenaArt>().ground.sharedMaterial;
            field.AnimateOperators(2.84f);
            foreach(var m in new[]{particles,ground})
                Require(m.shader.isSupported && Mathf.Approximately(m.GetFloat("_MapTime"),2.84f),"presentation clock");

            var first=Pixels(camera);
            field.AnimateOperators(2.84f);
            Require(Different(first,Pixels(camera))==0,"changed while paused");
            renderer.enabled=false;
            int visible=Different(first,Pixels(camera));
            Require(visible>40,"no particles on visible ground");
            renderer.enabled=true;
            Show(7);
            Require(Different(first,Pixels(camera))>1000,"lighting did not animate");
            Show(2.75f);
            field.AnimateOperators(2.84f);
            Require(Different(first,Pixels(camera))==0,"seek changed a rendered frame");

            Show(4,new[]{new WorldEffect{x=90,z=90,r=1}});
            var fog=Pixels(camera);
            renderer.enabled=false;
            Require(Different(fog,Pixels(camera))==0,"particles visible in full fog");
            Debug.Log($"MAP_FX_PASS {id} layout={map.unityJungle} quads={mesh.vertexCount/4} visiblePixels={visible}");
        }
        Require(!mesh && !particles && !ground,"runtime assets still alive after disposal");
    }

    static int Different(Color32[] a,Color32[] b)
    {
        int count=0;
        for(int i=0;i<a.Length;i++)
            if(a[i].r!=b[i].r || a[i].g!=b[i].g || a[i].b!=b[i].b)count++;
        return count;
    }

    static Color32[] Pixels(Camera camera)
    {
        const int w=640,h=360;
        var rt=RenderTexture.GetTemporary(w,h,24,RenderTextureFormat.ARGB32);
        var old=RenderTexture.active;
        var image=new Texture2D(w,h,TextureFormat.RGB24,false);
        try
        {
            camera.targetTexture=rt;
            camera.Render();
            RenderTexture.active=rt;
            image.ReadPixels(new Rect(0,0,w,h),0,0,false);
            return image.GetPixels32();
        }
        finally
        {
            camera.targetTexture=null;
            RenderTexture.active=old;
            RenderTexture.ReleaseTemporary(rt);
            Object.DestroyImmediate(image);
        }
    }
}
