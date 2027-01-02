using UnityEngine;
using UnityEngine.Rendering;

namespace AshLan
{
    public sealed partial class Battlefield
    {
        Mesh siteMesh;
        Material siteMaterial;

        // Match mode is selected at deployment. Normal match snapshots can also
        // contain training controls, so their presence is not a mode switch.
        void BindTidePracticeSites()
        {
            var atlas=Resources.Load<Texture2D>("AshTide11/TrainingSites");
            if(!atlas || campSites.Length!=12 || pitSites.Length!=2)
                throw new System.InvalidOperationException("潮痕遗迹训练营地与图集不匹配");
            const int count=14;
            const float texel=344f/8192;
            var vertices=new Vector3[count*4];
            var uv=new Vector2[vertices.Length];
            var triangles=new int[count*6];
            for(int i=0;i<count;i++)
            {
                bool pit=i>=12;
                var site=pit?pitSites[i-12]:campSites[i];
                int size=pit?640:384, left=pit?(i-12)*size:i%4*size, top=pit?1152:i/4*size;
                // The camera for each tile uses the full surface's texel grid.
                // Inset the rectangle to keep trilinear sampling within its gutter.
                const int border=16;
                float x=Mathf.Round(site.x/texel)*texel, z=Mathf.Round(site.z/texel)*texel;
                float r=(size*.5f-border)*texel;
                for(int k=0;k<4;k++)
                {
                    bool right=k>=2, north=k==1 || k==2;
                    vertices[i*4+k]=new Vector3(x+(right?r:-r),-.04f,z+(north?r:-r));
                    uv[i*4+k]=new Vector2((left+(right?size-border:border))/2048f,
                                           1f-(top+(north?border:size-border))/2048f);
                }
                int t=i*6,v=i*4;
                triangles[t]=v;triangles[t+1]=v+1;triangles[t+2]=v+2;
                triangles[t+3]=v;triangles[t+4]=v+2;triangles[t+5]=v+3;
            }
            siteMesh=new Mesh{name="Training inlays",hideFlags=HideFlags.DontSave};
            siteMesh.vertices=vertices;siteMesh.uv=uv;siteMesh.triangles=triangles;
            siteMaterial=new Material(tideGround){mainTexture=atlas,renderQueue=2001,hideFlags=HideFlags.DontSave};
            var root=new GameObject("Training inlays");
            root.transform.SetParent(scene.transform,false);
            root.AddComponent<MeshFilter>().sharedMesh=siteMesh;
            var renderer=root.AddComponent<MeshRenderer>();
            renderer.sharedMaterial=siteMaterial;
            renderer.shadowCastingMode=ShadowCastingMode.Off;
            renderer.receiveShadows=false;
        }

        void HideSanctuarySites()
        {
            // Only the blue channel encodes the enamel. Keep the canopy shadows.
            var block=new MaterialPropertyBlock();
            foreach(var tile in relief.tiles)
            {
                var renderer=tile.GetComponent<MeshRenderer>();
                renderer.GetPropertyBlock(block);
                block.SetFloat("_HideSiteMarks",1);
                renderer.SetPropertyBlock(block);
            }

            // SanctuaryPaving batches the camp rings and raised sun motifs with
            // steps, landings and flank paving. Filter a per-match mesh instance.
            var paving=relief.transform.Find("Paving/Inlay-Boss-Sanctums");
            if(!paving || campSites.Length==0)return;
            var filter=paving.GetComponent<MeshFilter>();
            var source=filter.sharedMesh;
            var vertices=source.vertices;
            var indices=source.triangles;
            float scale=paving.lossyScale.x;
            float r2=6.1f*6.1f*scale*scale;
            bool IsMark(Vector3 local)
            {
                var p=paving.TransformPoint(local);
                float D2(CampSite s)=>(p.x-s.x)*(p.x-s.x)+(p.z-s.z)*(p.z-s.z);
                foreach(var s in campSites)
                    if(D2(s)<r2)return true;
                foreach(var s in pitSites)
                {
                    if(D2(s)>100*scale*scale)continue;
                    float lift=(p.y-relief.Height(p.x,p.z))/scale;
                    // Stone is flush at .028. The inlaid dial begins at .040.
                    return lift>.034f;
                }
                return false;
            }
            int length=0;
            for(int i=0;i<indices.Length;i+=3)
            {
                if(IsMark(vertices[indices[i]]))continue;
                indices[length++]=indices[i];
                indices[length++]=indices[i+1];
                indices[length++]=indices[i+2];
            }
            if(length==indices.Length)return;
            siteMesh=UnityEngine.Object.Instantiate(source);
            siteMesh.hideFlags=HideFlags.DontSave;
            siteMesh.SetTriangles(indices,0,length,0,false);
            filter.sharedMesh=siteMesh;
        }
    }
}
