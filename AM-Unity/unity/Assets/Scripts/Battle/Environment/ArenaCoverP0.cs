using System;
using UnityEngine;

namespace AshLan
{
    public sealed partial class Battlefield
    {
        // Project the mask using the current map extents. Gameplay and hints use
        // analytic geometry. This texture is only for drawing the two views.
        const int CoverSizeP0=1024;
        Texture2D coverTextureP0;
        bool coverEnabledP0;
        int lastJointsP0=-1;

        bool InsidePlayableBrush(Brush brush,double x,double z) =>
            InsideBrush(brush,x,z) && (!coverEnabledP0 || SkillClear(new Vector2((float)x,(float)z)));

        // Nearest points between the active tower hull and the permanent
        // wall. Each gap is less than the sum of their two .65 margins.
        // This mark is visual only. Destroying a tower opens its original hull.
        static readonly (string tower,Vector2 start,Vector2 end)[] ArenaJointsP0={
            ("towerE4",new Vector2(37.680f,48.949f),new Vector2(37.198f,49.543f)),
            ("towerE5",new Vector2(27.926f,19.280f),new Vector2(28.578f,18.513f)),
            ("towerA4",new Vector2(-35.746f,-49.570f),new Vector2(-35.206f,-50.443f)),
            ("towerA5",new Vector2(-26.323f,-18.948f),new Vector2(-27.449f,-18.551f))
        };

        void SyncArenaCoverP0(Snapshot view)
        {
            bool enabled=view.balanceP0 && (artMap==MapData.TideId || artMap==AshRules.RuleCatalog.LegacyArenaId)
                && skillWalls.Count>0;
            if(enabled!=coverEnabledP0)
            {
                coverEnabledP0=enabled;
                if(enabled && !coverTextureP0)BuildArenaCoverP0();
                BindArenaCoverP0();
            }
            // All Tide towers already clear the walls. The legacy stone
            // joints only apply to recordings with the old tower locations.
            if(tideGround || !enabled || view.units==null)return;
            int joints=0;
            foreach(var unit in view.units)
            {
                if(unit==null || unit.kind!="tower" || !unit.alive)continue;
                for(int i=0;i<ArenaJointsP0.Length;i++)
                    if(unit.id==ArenaJointsP0[i].tower)joints|=1<<i;
            }
            if(joints==lastJointsP0)return;
            // Re-evaluate on forward and backward replay seeks. None of the
            // four small stone joints overlaps a brush on this layout.
            var pixels=coverTextureP0.GetRawTextureData<Color32>();
            for(int i=0;i<ArenaJointsP0.Length;i++)
            {
                var joint=ArenaJointsP0[i];
                var axis=joint.end-joint.start;
                bool closed=(joints&(1<<i))!=0;
                var box=CoverBoxP0(Vector2.Min(joint.start,joint.end)-Vector2.one,
                                   Vector2.Max(joint.start,joint.end)+Vector2.one);
                for(int z=box.yMin;z<box.yMax;z++)
                for(int x=box.xMin;x<box.xMax;x++)
                {
                    var p=CoverPointP0(x,z);
                    var v=p-joint.start;
                    float t=Vector2.Dot(v,axis)/axis.sqrMagnitude;
                    if(t<-.35f || t>1.35f)continue;
                    float offset=(v-t*axis).sqrMagnitude;
                    if(offset>.64f)continue;
                    bool blocked=false;
                    foreach(var wall in skillWalls)
                        if(wall.ClosedFootprint(p)){blocked=true;break;}
                    if(!blocked)continue;
                    Color32 stone=offset>.25f ? new Color32(195,162,108,240) : new Color32(83,72,58,235);
                    pixels[z*CoverSizeP0+x]=closed?stone:default;
                }
            }
            coverTextureP0.Apply(false,false);
            lastJointsP0=joints;
        }

        Vector2 CoverPointP0(int x,int z)=>new Vector2(
            ((x+.5f)*2/CoverSizeP0-1)*halfX,((z+.5f)*2/CoverSizeP0-1)*halfZ);

        RectInt CoverBoxP0(Vector2 lo,Vector2 hi)
        {
            int x=Mathf.Clamp(Mathf.FloorToInt((lo.x/halfX+1)*CoverSizeP0*.5f),0,CoverSizeP0);
            int z=Mathf.Clamp(Mathf.FloorToInt((lo.y/halfZ+1)*CoverSizeP0*.5f),0,CoverSizeP0);
            int r=Mathf.Clamp(Mathf.CeilToInt((hi.x/halfX+1)*CoverSizeP0*.5f),x,CoverSizeP0);
            int t=Mathf.Clamp(Mathf.CeilToInt((hi.y/halfZ+1)*CoverSizeP0*.5f),z,CoverSizeP0);
            return new RectInt(x,z,r-x,t-z);
        }

        void BuildArenaCoverP0()
        {
            coverTextureP0=new Texture2D(CoverSizeP0,CoverSizeP0,TextureFormat.RGBA32,false)
            {
                name="Arena walkable cover",filterMode=FilterMode.Bilinear,
                wrapMode=TextureWrapMode.Clamp,hideFlags=HideFlags.DontSave
            };
            var pixels=coverTextureP0.GetRawTextureData<Color32>();
            for(int i=0;i<pixels.Length;i++)pixels[i]=default;
            foreach(var bed in brushes)
            {
                var points=bed?.points28;
                if(points==null || points.Length<3)continue;
                var lo=new Vector2(points[0].x,points[0].z);
                var hi=lo;
                foreach(var point in points)
                {
                    var v=new Vector2(point.x,point.z);
                    lo=Vector2.Min(lo,v);hi=Vector2.Max(hi,v);
                }
                var box=CoverBoxP0(lo,hi);
                for(int z=box.yMin;z<box.yMax;z++)
                for(int x=box.xMin;x<box.xMax;x++)
                {
                    var p=CoverPointP0(x,z);
                    if(!InsideBrush(bed,p.x,p.y))continue;
                    pixels[z*CoverSizeP0+x]=SkillClear(p)
                        ? new Color32(79,170,102,108) : new Color32(111,103,92,166);
                }
            }
            if(tideGround)coverTextureP0.Apply(false,false);
        }

        void BindArenaCoverP0()
        {
            if(tideGround)
            {
                tideGround.SetFloat("_CoverP0",coverEnabledP0?1:0);
                tideGround.SetTexture("_CoverMapP0",coverTextureP0);
                return;
            }
            if(!relief)return;
            var properties=new MaterialPropertyBlock();
            foreach(var renderer in relief.GetComponentsInChildren<MeshRenderer>(true))
            {
                bool flowers=renderer.name.StartsWith("Flowers-",StringComparison.Ordinal);
                if(!flowers && !renderer.name.StartsWith("Ground-",StringComparison.Ordinal))continue;
                renderer.GetPropertyBlock(properties);
                properties.SetFloat("_CoverP0",coverEnabledP0?(flowers?2:1):0);
                properties.SetTexture("_CoverMapP0",coverTextureP0);
                renderer.SetPropertyBlock(properties);
            }
        }
    }
}
