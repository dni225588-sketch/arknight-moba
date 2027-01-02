using UnityEngine;
using UnityEngine.Rendering;
using System.Collections.Generic;

namespace AshLan
{
    public sealed partial class Battlefield
    {
        Texture2D tideCoast;
        GameObject tideNight;
        Light tideSun;
        Material nightStone,nightPlants;
        Material canopyMaterial;
        GameObject canopyRoot;
#if UNITY_EDITOR
        MeshFilter reefFilter;
        Mesh largePlantReef,smallPlantReef;
#endif
        readonly List<Mesh> tideAccents=new List<Mesh>();

        // R is falloff at a wall, G a bed, B a lane, A a lantern.
        // The texture uses the same fixed world coordinates as the map, including
        // the apron. Generate it once from the match's collision data.
        static Texture2D BuildCoast(MapData map,List<Vector2> lamps)
        {
            const int n=768;
            const float scale=n/344f;
            Color32[] pixels=new Color32[n*n];
            void Outline(Point[] pts,int channel)
            {
                if(pts==null || pts.Length<3)return;
                bool lane=channel==2;
                float width=scale*(lane?28f:channel==1?2.35f:4.8f);
                for(int i=0;i<pts.Length-(lane?1:0);i++)
                {
                    var p=pts[i];var q=pts[(i+1)%pts.Length];
                    float x=(p.x+172)*scale-.5f,y=(p.z+172)*scale-.5f;
                    float dx=(q.x-p.x)*scale,dy=(q.z-p.z)*scale;
                    float k=1/Mathf.Max(.0001f,dx*dx+dy*dy);
                    int x0=Mathf.Max(0,(int)(x+Mathf.Min(0,dx)-width));
                    int x1=Mathf.Min(n-1,(int)(x+Mathf.Max(0,dx)+width));
                    int y0=Mathf.Max(0,(int)(y+Mathf.Min(0,dy)-width));
                    int y1=Mathf.Min(n-1,(int)(y+Mathf.Max(0,dy)+width));
                    for(int row=y0;row<=y1;row++)
                    for(int col=x0;col<=x1;col++)
                    {
                        float u=col-x,v=row-y;
                        float t=Mathf.Clamp01((dx*u+dy*v)*k);
                        u-=t*dx; v-=t*dy;
                        float glow=1-Mathf.Sqrt(u*u+v*v)/width;
                        if(glow<=0)continue;
                        int s=row*n+col;
                        byte value=(byte)(255*glow);
                        if(lane){if(pixels[s].b<value)pixels[s].b=value;}
                        else if(channel==1){if(pixels[s].g<value)pixels[s].g=value;}
                        else if(pixels[s].r<value)pixels[s].r=value;
                    }
                }
            }
            foreach(var w in map.walls23) Outline(w.points,0);
            foreach(var b in map.brushes) Outline(b.points28,1);
            foreach(var lane in map.lanes) Outline(lane.points,2);
            // Receive the warm light at the foot of each pier.
            foreach(var lamp in lamps)
            {
                float x=(lamp.x+172)*scale-.5f,z=(lamp.y+172)*scale-.5f;
                for(int i=(int)x-18;i<=x+18;i++)
                for(int j=(int)z-18;j<=z+18;j++)
                {
                    if(i<0||j<0||i>=n||j>=n)continue;
                    float d=((i-x)*(i-x)+(j-z)*(j-z))/(scale*scale);
                    pixels[i+j*n].a=(byte)(255*Mathf.Exp(-d/11));
                }
            }
            var mask=new Texture2D(n,n,TextureFormat.RGBA32,true,true)
                {name="Tide / Shore distances",wrapMode=TextureWrapMode.Clamp,hideFlags=HideFlags.DontSave};
            mask.SetPixels32(pixels);
            mask.Apply(true,true);
            return mask;
        }

        void BuildNight(MapData map)
        {
            var shader=Resources.Load<Shader>("AshTide11/TideNightDetail");
            if(!shader)throw new System.InvalidOperationException("缺少夜海装饰着色器");
            tideSun=scene.transform.Find("Daylight").GetComponent<Light>();
            tideNight=new GameObject("Night coast");
            tideNight.transform.SetParent(scene.transform,false);
            nightStone=new Material(shader){name="Night / Piers",hideFlags=HideFlags.DontSave,renderQueue=2700};
            nightStone.SetTexture("_Vision",fog);
            nightStone.SetInt("_WriteDepth",1);
            nightPlants=new Material(nightStone){name="Night / Kelp",hideFlags=HideFlags.DontSave,renderQueue=2740};
            nightPlants.SetInt("_WriteDepth",0);
            GameObject Add(Mesh mesh,Material mat)
            {
                tideAccents.Add(mesh);
                var obj=new GameObject(mesh.name);
                obj.transform.SetParent(tideNight.transform,false);
                obj.AddComponent<MeshFilter>().sharedMesh=mesh;
                var renderer=obj.AddComponent<MeshRenderer>();
                renderer.sharedMaterial=mat;
                renderer.shadowCastingMode=ShadowCastingMode.Off;
                renderer.receiveShadows=false;
                return obj;
            }
            var lamps=new List<Vector2>();
            Add(TideNightProps.Build(lamps),nightStone);
            var reef=Add(TideNightFans.Build(true),nightPlants);
            var canopyShader=Resources.Load<Shader>("AshTide11/TideCanopy");
            if(!canopyShader || !canopyShader.isSupported)throw new System.InvalidOperationException("缺少植物墙着色器");
            canopyMaterial=new Material(canopyShader){name="Night / Coral walls",hideFlags=HideFlags.DontSave};
            canopyMaterial.SetTexture("_Vision",fog);
            var canopy=Resources.Load<Mesh>("AshTide11/MarineCanopy");
            if(!canopy)throw new System.InvalidOperationException("Missing MarineCanopy");
            canopyRoot=Add(canopy,canopyMaterial);
            tideAccents.Remove(canopy); // baked asset, owned by Resources
#if UNITY_EDITOR
            reefFilter=reef.GetComponent<MeshFilter>();
            largePlantReef=reefFilter.sharedMesh;
#endif
            Add(TideNightBeds.Build(brushes),nightPlants);
            Add(TideNightJellies.Build(),nightPlants);
            tideCoast=BuildCoast(map,lamps);
            tideGround.SetTexture("_Coast",tideCoast);
            tideGround.SetTexture("_MoonGrass",Resources.Load<Texture2D>("AshTide11/MoonGrass"));
            tideGround.SetTexture("_Soil",tideGround.mainTexture);
            tideGround.SetTexture("_Waterline",Resources.Load<Texture2D>("AshTide11/Waterline"));
            SetTideNight(true);
        }

        void SetTideNight(bool on)
        {
            tideNight.SetActive(on);
            tideGround.SetFloat("_Night",on?1:0);
            if(tideBuildings)tideBuildings.SetFloat("_TideDusk",on?1:0);
            if(siteMaterial)siteMaterial.SetFloat("_Night",on?1:0);
            if(oreMaterial)oreMaterial.SetFloat("_Night",on?1:0);
            tideSun.intensity=on?.28f:.95f;
            tideSun.color=on?new Color(.67f,.76f,1):Color.white;
        }
        static readonly int TideClock=Shader.PropertyToID("_PreviewTime");
        void SetTideTime(float seconds)
        {
            tideGround.SetFloat(TideClock,seconds);
            if(siteMaterial)siteMaterial.SetFloat(TideClock,seconds);
            nightStone.SetFloat(TideClock,seconds);
            nightPlants.SetFloat(TideClock,seconds);
            canopyMaterial.SetFloat(TideClock,seconds);
        }
#if UNITY_EDITOR
        public void PreviewMeadow(bool show)
        {
            tideGround.SetFloat("_Meadow",show?1:0);
            tideBuildings.SetFloat("_TideDusk",show && tideNight.activeSelf?1:0);
            if(siteMaterial)siteMaterial.SetFloat("_Meadow",show?1:0);
        }
        public void PreviewCanopy(bool show)
        {
            if(!show && !smallPlantReef)
            {
                smallPlantReef=TideNightFans.Build();
                tideAccents.Add(smallPlantReef);
            }
            reefFilter.sharedMesh=show?largePlantReef:smallPlantReef;
            canopyRoot.SetActive(show);
        }
        public void PreviewNight(bool on,float seconds=0)
        {
            SetTideNight(on);
            SetTideTime(seconds);
        }
#endif
        void DisposeNight()
        {
            foreach(var mesh in tideAccents) DestroyOwned(mesh);
            tideAccents.Clear();
            DestroyOwned(tideCoast);
            DestroyOwned(nightStone);
            DestroyOwned(nightPlants);
            DestroyOwned(canopyMaterial);
        }
    }
}
