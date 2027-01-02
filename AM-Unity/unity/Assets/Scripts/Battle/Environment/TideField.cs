using System;
using UnityEngine;
using UnityEngine.Rendering;

namespace AshLan
{
    public sealed partial class Battlefield
    {
        // One orthographic surface calibrated to BattleCamera at 56 degrees.
        // The centre 296 metres share the simulation's XZ origin. The last
        // 24 metres on each edge are spectator scenery, outside the nav grid.
        Material tideGround,tideBuildings;
        Mesh tideSurface;

        Transform BindTideField(MapData map)
        {
            var tex=Resources.Load<Texture2D>("AshTide11/Surface");
            var shader=Resources.Load<Shader>("AshTide11/TideField");
            var source=Resources.Load<GameObject>("Relief/Tideworks");
            var group=source?source.transform.Find("Defences"):null;
            if(!shader || !tex || !group || Mathf.Abs(halfX-148)>.01f || Mathf.Abs(halfZ-148)>.01f)
                throw new InvalidOperationException("潮痕遗迹地图资源或尺寸不匹配");
            ordinaryGround.enabled=false;
            var board=new GameObject("潮痕遗迹 / 战场");
            board.transform.SetParent(scene.transform,false);
            const float s=172;
            tideSurface=new Mesh{name="Ash Tide / Field",hideFlags=HideFlags.DontSave};
            tideSurface.vertices=new[]{new Vector3(-s,-.05f,-s),new Vector3(-s,-.05f,s),new Vector3(s,-.05f,s),new Vector3(s,-.05f,-s)};
            tideSurface.uv=new[]{Vector2.zero,Vector2.up,Vector2.one,Vector2.right};
            tideSurface.triangles=new[]{0,1,2,0,2,3};
            tideSurface.RecalculateBounds();
            board.AddComponent<MeshFilter>().sharedMesh=tideSurface;
            var surface=board.AddComponent<MeshRenderer>();
            surface.shadowCastingMode=ShadowCastingMode.Off;surface.receiveShadows=false;
            tideGround=new Material(shader){name="Ash Tide / Daylight",mainTexture=tex,hideFlags=HideFlags.DontSave};
            tideGround.SetTexture("_Vision",fog);
            surface.sharedMaterial=tideGround;
            BuildRim();
            BuildNight(map);

            // Clone only the interactive sub-tree, never the old map or its colliders.
            var roots=UnityEngine.Object.Instantiate(group,scene.transform,false);
            roots.name="Defences";
            var original=roots.GetComponentInChildren<MeshRenderer>(true).sharedMaterial;
            tideBuildings=new Material(original){name="Ash Tide / Defences",hideFlags=HideFlags.DontSave};
            tideBuildings.SetTexture("_Vision",fog);
            tideBuildings.SetVector("_Extent",new Vector4(halfX,halfZ,0,0));
            tideBuildings.SetFloat("_Tideworks",0);
            tideBuildings.SetFloat("_TideDusk",1);
            foreach(var renderer in roots.GetComponentsInChildren<MeshRenderer>(true))
                renderer.sharedMaterial=tideBuildings;
            void Place(string id,MapSite site)
            {
                var t=roots.Find(id);
                if(t==null||site==null)throw new InvalidOperationException("缺少建筑 "+id);
                t.localPosition=new Vector3(site.x,0,site.z);
                t.localScale=Vector3.one*(id.StartsWith("base",StringComparison.Ordinal)?.98f:.91f);
                t.gameObject.SetActive(false);
            }
            Place("baseA",map.allyBase);Place("baseE",map.enemyBase);
            for(int i=0;i<11;i++){Place("towerA"+i,map.towersA[i]);Place("towerE"+i,map.towersE[i]);}
            Debug.Log("ASH_TIDE_FIELD_READY tex="+tex.width+" sites="+roots.childCount+" walls="+map.walls23?.Length+" brush="+map.brushes?.Length);
            return roots;
        }
    }
}
