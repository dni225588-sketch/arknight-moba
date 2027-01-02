Shader "Ash/Diffused terrain" {
    Properties {
        _District ("Canopy, weathering and fractures", 2D) = "black" {}
        _Tideworks ("Fallen cathedral", Float) = 0
        _MainTex ("Surface", 2D) = "white" {}
        [Toggle(_SUNLIT_CANAL)] _SunlitCanal ("Sanctuary lighting", Float) = 0
        _Courses ("Lane coordinates and plaza mask", 2D) = "white" {}
        _GardenMask ("Cast shadows and water", 2D) = "black" {}
        _CourtField ("Camp inlays and canopy contact", 2D) = "black" {}
        _HideSiteMarks ("Hide spawn inlays", Float) = 0
        _ArcadeLight ("Lantern light",2D) = "black" {}
        _Vision ("Visibility overlay", 2D) = "black" {}
        [HideInInspector] _CoverMapP0 ("Walkable cover and tower joints", 2D) = "black" {}
        [HideInInspector] _CoverP0 ("Cover overlay mode", Float) = 0
        _Extent ("Half extents", Vector) = (128,128,0,0)
        _FogEnabled ("Runtime team fog", Float) = 0
        [HideInInspector] _SkyLight ("Ground lighting", Float) = 0
        [HideInInspector] _MapTime ("Match clock", Float) = 0
    }
    SubShader {
        Tags { "RenderType"="Opaque" }
        Cull Off
        Pass {
            CGPROGRAM
            #pragma target 3.0
            #pragma vertex vert
            #pragma fragment frag
            #pragma shader_feature_local _SUNLIT_CANAL
            #include "UnityCG.cginc"
     #include "../../CityLandmarks/HeroClearance.cginc"
            #include "../../CityLandmarks/ReedLane.cginc"
            #include "../../CityLandmarks/Horizon.cginc"
            sampler2D _MainTex, _Vision, _GardenMask, _Courses, _CourtField;
            sampler2D _CoverMapP0;
            half _CoverP0;
            float4 _Extent;
            sampler2D _District;
            half _Tideworks;
            half _HideSiteMarks;
            half _FogEnabled, _Scenery;
            half _SkyLight;
            float _MapTime;
            struct Input { float4 vertex:POSITION; float3 normal:NORMAL; float2 uv:TEXCOORD0; fixed4 color:COLOR; };
            struct Varying { float4 pos:SV_POSITION; float2 uv:TEXCOORD0; float2 fogUV:TEXCOORD1; float3 world:TEXCOORD2; half4 color:COLOR; };
            Varying vert(Input v) {
                Varying o;
                o.uv = v.uv;
                float3 world = mul(unity_ObjectToWorld,v.vertex).xyz;
                #if !defined(_SUNLIT_CANAL)
                if(_Extent.w>.5)MoveMidShoulder(world,_Extent.w);
                #endif
                o.world=world;
                o.pos = UnityWorldToClipPos(world);
                o.fogUV = .5 + .5*world.xz/_Extent.xy;
                half light = saturate(dot(UnityObjectToWorldNormal(v.normal),normalize(float3(-.42,.84,.33))));
                o.color = half4(v.color.rgb * (.82 + .19*light),0);
                // Evaluate the shifting cloud cover on the terrain grid, before
                // the existing fog composite. Props use the unmodified material.
                if(_SkyLight>.5) {
                    float2 q=world.xz*float2(.099,.113)+_MapTime*float2(-.119,.06);
                    float gust=sin(q.y*.64+q.x*.57)+.48*sin(q.y*1.84-q.x*.76);
                    float cloud=cos(q.x+gust)+.58*sin(q.y+gust*.45)+.23*cos(2.2*q.x-1.64*q.y);
                    o.color.a=smoothstep(-1.51,1.62,cloud);
                }
                return o;
            }
            // Fixed world coordinates keep the masonry still when the camera pans.
            float hash21(float2 p) {
                float3 a=frac(p.xyx*float3(.1031,.1030,.0973));
                a+=dot(a,a.yzx+33.33);
                return frac((a.x+a.y)*a.z);
            }
            float valueNoise(float2 p) {
                float2 q=floor(p), r=frac(p);
                r=r*r*(3-2*r);
                return lerp(lerp(hash21(q),hash21(q+float2(1,0)),r.x),
                    lerp(hash21(q+float2(0,1)),hash21(q+1),r.x),r.y);
            }
            half lineAA(float d, float size, float aa) {
                return 1-smoothstep(size-aa*.5,size+aa*.5,abs(d));
            }
            #if defined(_SUNLIT_CANAL)
            #if defined(SHADER_API_D3D11)
            // Match the limestone and soil already baked by Tideworks.LandMask.
            // G/B hold wear, R/A hold non-repeatable shadows and fissures.
            // Mirror the clamped map after rotation to avoid seams. The two
            // samples span a small bevel, fixed in the world as the view moves.
            half3 tideSurfaceDetail(float2 p, half2 wear, half planting)
            {
                float2 rotated=float2(.8*p.x+.6*p.y,.8*p.y-.6*p.x);
                // 1024 texels in each mirrored 51.2 m section (20 texels/m).
                float2 uv=(rotated+.34*(wear-.46))/102.4+float2(.137,.319);
                float2 offset=float2(-.26,.966)*(.94/2048);
                half2 a=tex2D(_District,abs(frac(uv+offset)*2-1)).gb;
                half2 b=tex2D(_District,abs(frac(uv-offset)*2-1)).gb;
                half relief=clamp(dot(a-b,half2(.052,.173)),-.051,.051);
                half mineral=smoothstep(.58,.78,a.y)*.024-smoothstep(.53,.75,1-a.y)*.021;
                half3 vein=half3(1.04,1.0,.91)*(relief+mineral);
                half3 leaf=half3(.71,1.09,.52)*(relief+mineral*1.48);
                return lerp(vein,leaf,planting);
            }
            #endif
            half3 pavement(float2 st,float pixel,half3 tint,half joints,half variation) {
                float2 edge=frac(st)-.5;
                float2 seam=.5-abs(edge);
                float grout=min(seam.x,seam.y);
                float relief=lineAA(grout,.022,pixel*.53);
                float lip=lineAA(grout-.036,.017,pixel*.43);
                float cell=hash21(floor(st));
                return tint*(.95+variation*(cell-.43)-relief*joints+
                    lip*(edge.x+edge.y<0?.115:-.04));
            }
            // World-space nave paving continues through the ford. The only raised
            // geometry is the chipped coping on each side of the water.
            half3 naveFloor(float2 lane, float pixel, half4 wear, half fleck, half sun)
            {
                float bank=abs(lane.y);
                float bridge=1-smoothstep(13,28,abs(lane.x));
                float edge=bank-bridge*1.45;
                half damp=smoothstep(4.9,9.1,edge+.64*(fleck-.5));
                half grain=wear.g-.5, vein=wear.b-.5;
                half2 grit=tex2D(_District,abs(frac(lane*.0087+.29)*2-1)).gb-.5;
                float2 q=lane+.39*(wear.gb-.5)+.14*(fleck-.5)+.19*grit;
                // Quarried courses with unequal lengths, clipped corners and a
                // narrow sun-facing bevel instead of a continuous rectangular grid.
                float row=floor(q.y/2.12+.5);
                float seed=hash21(float2(row,13));
                float span=lerp(2.83,4.73,seed);
                float2 grid=float2(q.x/span+seed*5.2,q.y/2.12+.5);
                float2 local=frac(grid)-.5;
                float2 gap=(.5-abs(local))*float2(span,2.12);
                float slab=hash21(floor(grid));
                float cut=(gap.x+gap.y-.08-.29*slab)*.7071;
                float d=min(cut,min(gap.x,gap.y))+.087*vein;
                float aa=max(.038,pixel*.84);
                half crack=1-smoothstep(.013-aa*.55,.043+aa*.55,d);
                half bevel=lineAA(d-.087,.043,aa);
                half lit=gap.x<gap.y?sign(local.x):sign(local.y);
                half3 stone=lerp(half3(.403,.449,.448),half3(.628,.609,.513),.37+.27*slab+.18*sun);
                stone+=.17*grain+.148*vein+.093*(fleck-.5)+.021*(slab-.5)+.095*grit.x+.087*grit.y;
                stone*=1-.169*crack+.071*lit*bevel;
                #if defined(SHADER_API_D3D11)
                // Preserve both the tile outline and the lit lip at player scale.
                stone*=1+(1-smoothstep(.065,.17,pixel))*(.064*lit*bevel-.11*crack);
                #endif
                half moss=saturate(damp*(.76+grain*1.81+vein+.33*crack+grit.x));
                stone=lerp(stone,half3(.221,.313,.244)+.14*grain,moss*.74);
                stone*=1-.13*damp;
                // Interrupted bronze verge, dark wet stone nearest the channel.
                float rim=edge+.08*vein;
                half intact=smoothstep(.39,.73,wear.g+.47*vein+.22*fleck+.29*grit.y);
                stone*=1-.16*lineAA(rim-6.93,.43,aa);
                stone=lerp(stone,half3(.693,.542,.321)+.14*grain,
                    intact*lineAA(rim-6.62,.063,aa)*.64);
                UNITY_BRANCH if(dot(lane,lane)<32)
                {
                    // A worn quatrefoil, flush with a ring of radial voussoirs.
                    float2 uv=abs(lane);
                    float r=length(uv);
                    half outer=lineAA(r-4.53,.52,aa);
                    float2 folded=float2(max(uv.x,uv.y),min(uv.x,uv.y));
                    float lobe=length(folded-float2(1.93,0))-1.69;
                    float2 axis=abs(float2(uv.x-uv.y,uv.x+uv.y))*.707107;
                    float joint=min(min(uv.x,uv.y),min(axis.x,axis.y));
                    joint=min(joint,abs(.382683*max(folded.x,folded.y)-.92388*folded.y));
                    half3 seal=half3(.432,.469,.456)+grain*.156+vein*.068+.07*(fleck-.5);
                    stone=lerp(stone,seal,(1-smoothstep(4.98,5.1,r))*.75);
                    stone*=1-outer*(.115+.16*lineAA(joint,.032,aa));
                    half groove=max(lineAA(abs(r-4.53)-.47,.083,aa),lineAA(lobe,.139,aa));
                    half metal=max(lineAA(r-4.1,.055,aa),lineAA(lobe,.052,aa));
                    stone*=1-.25*groove;
                    stone=lerp(stone,half3(.705,.566,.34)+grain*.19,metal*intact*.9);
                    // Let daylight catch the raised bronze of the bridge seal.
                    float glint=.5+.5*cos(lane.x*.75-lane.y*.52+_MapTime*.91);
                    half gold=lineAA(lobe,.081,aa)+.48*lineAA(r-4.1,.067,aa);
                    half shine=1-smoothstep(.06,.45,abs(lobe));
                    stone+=half3(.58,.36,.125)*(gold+.29*shine)*(.35+.65*glint)*step(.5,_SkyLight);
                }
                stone*=1-wear.r*half3(.41,.35,.26);
                return lerp(stone,half3(.203,.219,.201),smoothstep(.08,.69,wear.a)*.54);
            }
            half3 street(half3 stone,float4 plan,float pixel,half patina) {
                float d=plan.r*9;
                float2 phase=plan.gb*2-1;
                // Seven staggered courses of ivory marble. The 4.1 m repeat
                // follows the bend of the lane instead of the texture axes.
                float row=floor((d+.86)/1.72);
                float turn=fmod(row,2)*2-1;
                float seamA=length(phase-float2(turn,0))*.65;
                float seamB=abs(frac(d/1.72)*1.72-.86);
                float joint=min(seamA,seamB);
                half variation=.022*cos(.84*row+phase.x+.33*phase.y)+patina*.37;
                half3 c=lerp(half3(.876,.841,.759),stone,.16)+variation;
                c-=half3(.078,.058,.02)*smoothstep(3.8,6.1,d);
                c*=1-lineAA(joint,.036,pixel)*.143+.062*lineAA(joint-.074,.035,pixel);
                half3 curb=half3(.951,.913,.827)+phase.x*.019+patina*.45;
                curb*=1-lineAA(phase.y,.062,pixel*1.4)*.13;
                c=lerp(c,curb,smoothstep(5.95,6.08,d));
                // A pair of gilt fillets is set into the light stone border.
                float fillet=min(abs(d-6.02),abs(d-7.51));
                // Give the gold a bronze edge and a narrow sunlit bevel.
                // Both bands remain legible at the full-map camera distance.
                half3 gilt=half3(.735,.548,.282)+phase.x*.032;
                c=lerp(c,half3(.57,.436,.277),lineAA(fillet,.229,pixel));
                c=lerp(c,gilt,lineAA(fillet,.155,pixel));
                c+=half3(.18,.165,.114)*lineAA(fillet-.25,.048,pixel);
                return c*(1-.273*lineAA(d-7.89,.112,pixel));
            }
            // Set a compass rose into the floor at each spawn. This is permanent
            // terrain, so it cannot disclose a hidden monster or its respawn.
            half3 court(half3 ground,float3 field,float grain) {
                float2 q=(field.rg*255-128)/92;
                float r=length(q);
                float aa=max(.014,fwidth(r));
                float kind=round(field.b*5.1);
                float2 a=abs(q);
                float2 axis=float2(max(a.x,a.y),min(a.x,a.y));
                float2 diag=float2(axis.x+axis.y,axis.x-axis.y)*.707107;
                float petal=min(axis.y,diag.y);
                half3 accent=kind<1.5?half3(.78,.64,.34):kind<2.5?half3(.115,.65,.87):
                    kind<3.5?half3(.91,.31,.14):kind<4.5?half3(.98,.69,.19):half3(.66,.49,.89);
                float seam=lineAA(r-.94,.062,aa)+lineAA(r-.745,.018,aa);
                float segments=smoothstep(.038,.058,petal);
                float diamond=abs(r-.86)+petal*1.38;
                float ray=1-smoothstep(.54,.57,r+petal*3.8);
                half3 stone=lerp(ground,half3(.48,.44,.326)+grain*.13,.48);
                stone+=.052*lineAA(r-.64,.06,aa);
                stone*=1-.25*lineAA(petal,.013,aa)*smoothstep(.43,.66,r);
                stone=lerp(stone,half3(.15,.20,.19),saturate(seam)*.86);
                stone=lerp(stone,accent,segments*lineAA(r-.94,.035,aa));
                stone=lerp(stone,accent,ray*.67);
                stone=lerp(stone,half3(1,.88,.55),1-smoothstep(.107,.135,diamond));
                stone=lerp(stone,accent,1-smoothstep(.064,.087,diamond));
                return lerp(ground,stone,1-smoothstep(1.01,1.16,r));
            }
            #endif
            half3 water(float2 p,half3 color,half shoal,float pixel) {
                float t=_SkyLight>.5?_MapTime:_Time.y;
                float2 flow=float2(p.x-p.y,p.x+p.y)*.707107;
                float broad=valueNoise(flow*.083+float2(t*.037,0));
                float swell=sin(flow.y*.72+t*.47)+sin(flow.x*.45-t*.34);
                float2 distortion=float2(swell*.11,broad*1.24+sin(flow.x*.82+t*.46)*.17);
                float crest=valueNoise((flow+distortion)*float2(1.48,3.17)+float2(-t*.26,t*.19));
                float reflected=valueNoise(flow*float2(.22,.81)+distortion);
                float sun=smoothstep(.73,.935,crest)*smoothstep(.47,.86,reflected);
                // Reserve the strongest blue for target and movement cues.
                half3 deep=half3(.146,.243,.316);
                half3 light=half3(.333,.672,.668);
                half3 c=lerp(deep,light,saturate(broad*.74+reflected*.19+shoal*.65));
                c=lerp(c,color,.24)+swell*.008+half3(.072,.086,.084)*(crest-.48);
                c+=half3(.235,.21,.145)*sun*(1-smoothstep(.18,.65,pixel));
                float2 ripple=flow*float2(1.06,1.57)+distortion*.85;
                float crestLine=sin(ripple.x+reflected*3.2+t*.21)+cos(ripple.y+broad*4.3-t*.46);
                half caustic=lineAA(crestLine,.061,.17+pixel*.42);
                c+=caustic*half3(.105,.173,.154)*(.12+reflected*.95);
                c+=shoal*half3(.175,.157,.11)*(crest+.24);
                return c;
            }
            fixed4 frag(Varying i):SV_Target {
                UNITY_BRANCH if(_Scenery>.5)FadeHeroCover(i.world,i.pos.xy);
                fixed3 c = tex2D(_MainTex,i.uv).rgb * i.color.rgb;
                #if defined(_SUNLIT_CANAL)
                float2 p=(i.fogUV-.5)*_Extent.xy*2;
                float pixel=max(length(ddx(p)),length(ddy(p)));
                float outer=max(abs(p.x)-_Extent.x,abs(p.y)-_Extent.y);
                if(outer>.001) {
                    if(outer>36)return fixed4(AshHorizon(p),1);
                    half3 sea=water(p,half3(.139,.247,.301),exp(-outer*.18),pixel);
                    sea*=.56+.39*smoothstep(1.85,5.8,outer);
                    sea=lerp(sea,half3(.092,.157,.184),smoothstep(2,34,outer));
                    if(_Extent.w>.5)sea=ReedDusk(sea);
                    return fixed4(lerp(sea,AshHorizon(p),smoothstep(3,36,outer)),1);
                }
                float2 shadeUV=i.uv,roadUV=i.uv;
                if(_Extent.w>.5)WideLaneUV(p,_Extent.xy,shadeUV,roadUV);
                half3 garden=tex2D(_GardenMask,shadeUV).rgb;
                half4 land=half4(0,.5,.5,0);
                if(_Tideworks>.5)land=tex2D(_District,i.uv);
                if(_Tideworks>.5)garden.g=max(garden.g,1-smoothstep(8.4,13.6,length(p-float2(106,-93))+land.b*1.8));
                float4 courses=tex2D(_Courses,roadUV);
                float4 detail=tex2D(_CourtField,shadeUV);
                detail.b*=1-_HideSiteMarks;
                float2 diagonal=float2(p.x+p.y,p.x-p.y)*.707107;
                float sun=valueNoise(p*.028+3.36);
                half high=smoothstep(18,96,diagonal.y);
                half low=smoothstep(18,96,-diagonal.y);
                half flank=high+low;
                float fleck=valueNoise(p*.43);
                half patina=(garden.b-.5)*.134+(fleck-.47)*.058;
                half lawn=smoothstep(.09,.81,1-2*courses.a+(fleck-.5)*.27);
                half plazaMask=saturate(2*courses.a-1);
                half3 stone=(c-.54)*1.13+.50;
                float road=(1-smoothstep(7.86,8.17,courses.r*9))*(1-plazaMask);
                if(_Tideworks>.5)
                {
                    // Break up the verge independently of the combat corridor.
                    half fringe=(land.g-.5)*.16+(land.b-.5)*.21+(fleck-.5)*.085;
                    float eroded=1-smoothstep(.63,.98,courses.r+fringe*saturate((1-courses.r)*5));
                    road=lerp(road,eroded*(1-plazaMask),flank);
                    // Shade the verge under the new paving as well. Otherwise the old
                    // road's bounds leave a sharp strip of unshaded ground on each side.
                    road*=lerp(flank,1,smoothstep(123,155,abs(diagonal.x)));
                }
                // Shade only exposed materials. At boundaries retain the two
                // adjoining finishes, including the stone seen through the ford.
                UNITY_BRANCH if(road<1 && garden.g<.91) {
                    UNITY_BRANCH if(lawn<1 && plazaMask<1) {
                        float2 grid=float2(p.x+.21*p.y,p.y-.21*p.x)/float2(2.46,1.28);
                        grid.x+=frac(floor(grid.y)*.5);
                        c=pavement(grid,pixel,stone*half3(1.005,1.025,1.118),.071,.058)+patina;
                    }
                    UNITY_BRANCH if(plazaMask>0) {
                        float2 tile=diagonal/2.54;
                        half3 plaza=pavement(tile,pixel,lerp(stone,half3(.938,.91,.865),.80),.114,.046);
                        float2 bevel=abs(frac(tile*.5+.5)-.5);
                        float corner=(bevel.x+bevel.y)*5.08;
                        plaza=lerp(plaza,half3(.784,.665,.445),1-smoothstep(.134,.21,corner));
                        plaza=lerp(plaza,half3(.98,.879,.656),1-smoothstep(.078,.126,corner));
                        c=lerp(c,plaza+patina,plazaMask);
                    }
                    UNITY_BRANCH if(lawn>0) {
                        // Cool shade under the arcades and warmer open glades.
                        float sprigs=valueNoise(p*3.73+fleck*1.62);
                        float fringe=smoothstep(.60,.86,sprigs)*smoothstep(.33,.81,fleck);
                        float moss=saturate((fleck-.5)*.32+(sprigs-.5)*.31+(stone.g-.36)*1.56+sun*.23);
                        half3 green=lerp(half3(.083,.26,.218),half3(.486,.663,.325),moss);
                        float canopy=smoothstep(.24,.69,valueNoise(p*.166+sun*1.6));
                        green+=half3(.126,.127,.035)*fringe+patina*.49;
                        green*=lerp(half3(.77,.91,1.02),half3(1.13,1.05,.91),canopy);
                        green+=half3(.22,.20,.08)*smoothstep(.825,.94,sprigs)*canopy;
                        half edge=lawn*(1-lawn);
                        c=lerp(c,green,lawn+edge*(sprigs-.5)*1.6)*(1-.33*edge);
                    }
                }
                half3 shoulder=c;
                UNITY_BRANCH if(road>.001) c=lerp(c,street(stone,courses,pixel,patina),road);
                if(_Tideworks>.5)
                {
                    // Chipped flagstones intermittently emerge through the towpath.
                    // Side paths use the road mask. The nave uses its own continuous stonework.
                    half grain=(land.b-.5)*.23+(land.g-.5)*.28;
                    half3 path=lerp(half3(.514,.469,.401),half3(.439,.452,.451),high);
                    half3 turf=lerp(half3(.336,.367,.281),half3(.202,.308,.303),high);
                    if(road>.002 && flank>.001)
                    {
                        float2 warped=p+(land.gb-.5)*.94+(fleck-.5)*.43;
                        float2 st=(warped+float2(.23*warped.y,-.23*warped.x))/float2(3.34,1.94);
                        st.x+=hash21(float2(3,floor(st.y)))*2.0;
                        half stones=hash21(floor(st));
                        half wear=courses.r*.67+grain*2.6+.51*(stones-.43)+.45*(fleck-.39);
                        half3 slab=pavement(st,pixel,path+.098+grain*.71,.225,.245);
                        half border=smoothstep(.42,.97,courses.r+grain*1.12+.19*(fleck-.5));
                        half3 verge=lerp(path,turf,.13+.84*border)+grain*1.26;
                        half3 mixed=lerp(slab,verge,smoothstep(.11,.52,wear));
                        c=lerp(c,lerp(shoulder,mixed,road),flank);
                    }
                    if(road<1)
                    {
                        half overgrowth=saturate((land.g-.35)*1.56+(land.b-.50)*.8);
                        half3 dirt=lerp(path+grain,turf+grain*.72,overgrowth);
                        half trail=(1-road)*(1-lawn)*(1-plazaMask);
                        c=lerp(c,dirt,trail*(.42+.43*flank));
                        c=lerp(c,turf+grain*.83,lawn*(1-road)*(.18+.23*flank));
                        half3 stoneColor=diagonal.x>0?half3(.97,.91,.87):half3(.84,.934,.95);
                        c*=lerp(half3(1,1,1),stoneColor+grain*.32,plazaMask);
                    }
                }
                // Feather wet limestone on both approaches to the ford.
                float reaches=road*(1-smoothstep(12.4,23.0,abs(diagonal.x)+1.4*(fleck-.5)));
                UNITY_BRANCH if(garden.g>.01 || reaches>.01) {
                    half bank=4*garden.g*(1-garden.g);
                    // The river continues across mid. Let its animated ripples
                    // wash over the pale, submerged paving between the reeds.
                    half ford=road*(1-smoothstep(6.6,8.65,abs(diagonal.y)));
                    half shallows=saturate(bank*.52+.54*smoothstep(.38,.74,stone.r)+.4*ford);
                    half3 stream=water(p,stone,shallows,pixel);
                    if(_Tideworks>.5)
                    {
                        stream=lerp(stream,stream*half3(.82,.82,.99)+half3(.038,.025,.047),high);
                        stream=lerp(stream,stream*half3(1.06,1.04,.89),low*.78);
                        half pool=saturate(1-length((p-float2(106,-92))*.087));
                        stream=lerp(stream,stream*half3(.62,.71,.88)+half3(.036,.027,.07),pool);
                        float dist=length(p-float2(105,-83.38));
                        UNITY_BRANCH if(dist<5.2)
                        {
                            float wave=frac((dist+.37*land.b)*.53-(_SkyLight>.5?_MapTime:_Time.y)*.46);
                            half crest=lineAA(wave-.43,.027,.089)*(1-smoothstep(1,5.2,dist));
                            half churn=1-smoothstep(.31,1.64,dist+fleck*.61);
                            stream=lerp(stream,half3(.74,.94,1),.64*churn+.26*crest);
                        }
                    }
                    half3 bed=lerp(c,stone,.59);
                    stream=lerp(stream,bed,.51*ford);
                    c=lerp(c,stream,lerp(smoothstep(.04,.91,garden.g),reaches,ford));
                    half foam=lineAA(garden.g-.65+(fleck-.5)*.23,.09,.24);
                    float shore=tex2D(_GardenMask,i.uv+float2(.004,.004)).g-
                                tex2D(_GardenMask,i.uv-float2(.004,.004)).g;
                    float wash=.5+.5*sin(7*fleck+3.2*diagonal.y-_Time.y*1.8);
                    c+=half3(.09,.21,.16)*abs(shore)*garden.g*(.32+.68*wash)*(1-ford);
                    c+=half3(.30,.31,.24)*foam*(.38+fleck*.62)*(1-ford);
                }
                UNITY_BRANCH if(detail.b>.08) c=court(c,detail.rgb,fleck);
                c*=1-detail.a*half3(.45,.32,.19);
                // Warm highlights, blue sky fill and long, stationary afternoon shadows.
                half shade=1-smoothstep(.18,.72,sun);
                c*=half3(1.046,1.023,.987)-shade*half3(.114,.085,.03);
                if(_Tideworks>.5)c*=1-land.r*half3(.43,.368,.26);
                else c*=1-garden.r*half3(.48,.39,.26);
                // Keep the centre channel deep and the two banks shallow.
                UNITY_BRANCH if(_Extent.z>1 && _Extent.z<1.2 && abs(diagonal.x)<22 && abs(diagonal.y)<72) {
                    float2 axis=abs(diagonal);
                    half deck=max(axis.x-18,axis.y-lerp(7.2,10.8,_Extent.w));
                    half shadow=1-smoothstep(0,1.05,deck);
                    half waterline=smoothstep(5,15,axis.x+3*(fleck-.5))*garden.g;
                    half wash=waterline*smoothstep(7,17,axis.y)*(1-smoothstep(60,72,axis.y));
                    c=lerp(c,half3(.29,.72,.65)+(.12*fleck),.31*wash);
                    float2 offset=(diagonal*sign(diagonal.y)-float2(7.55,47))/float2(3.15,8.2);
                    half reeds=1-smoothstep(.5,1.17,dot(offset,offset));
                    c*=1-max(shadow*.30,reeds*.5)*half3(.94,.72,.56);
                }
                // Legacy layout 5 recordings retain the old landmark shadows.
                UNITY_BRANCH if(_Extent.z>1.2 && abs(diagonal.x)<24 && abs(diagonal.y)<56) {
                    float2 axis=abs(diagonal);
                    half foot=min(length(axis-float2(16,10.5))-2.35,length(axis-float2(0,46))-3.6);
                    half deck=max(axis.x-20,axis.y-7.2);
                    half shadow=1-smoothstep(-.15,1.5,min(foot,deck));
                    c*=1-shadow*half3(.51,.4,.32);
                }
                #endif
                #if !defined(_SUNLIT_CANAL)
                // Only the tournament floor has flat turquoise canal inlays.
                // Their colour mask follows the artwork, including the two islands.
                if(_SkyLight>1.5)
                {
                    float2 p=(i.fogUV-.5)*_Extent.xy*2;
                    float pixel=max(length(ddx(p)),length(ddy(p)));
                    half wet=smoothstep(.069,.155,min(c.g,c.b)-c.r);
                    c=(c-.7)*1.18+half3(.54,.565,.584);
                    UNITY_BRANCH if(wet>.001)
                        c=lerp(c,water(p,c,.13,pixel),wet*.92);
                }
                if(_Tideworks>.5)
                {
                    float2 world=(i.fogUV-.5)*_Extent.xy*2;
                    half stain=saturate(.54+.23*sin(world.x*.76+world.y*.24)+.22*sin(world.y*.65-world.x*.38));
                    c*=lerp(half3(.90,.89,.86),half3(.70,.79,.76),stain);
                }
                #endif
                if(_Tideworks>.5)
                {
                    #if defined(_SUNLIT_CANAL)
                        half4 weather=land;
                        half wet=smoothstep(.18,.84,garden.g);
                    #else
                        half4 weather=tex2D(_District,i.fogUV);
                        half wet=0;
                    #endif
                    half gray=dot(c,half3(.23,.62,.15));
                    half distress=saturate(.61+(weather.g-.5)*1.39+(weather.b-.5)*.63);
                    half3 dusk=lerp(c,gray*half3(.994,1.004,1.009),.24+.12*distress);
                    dusk*=1-.21*smoothstep(.33,.86,gray);
                    dusk+=half3(.051,.044,.029)*distress-.024;
                    half3 river=lerp(half3(.077,.128,.239),half3(.365,.561,.61),saturate(gray*1.21));
                    c=lerp(dusk,river+(c-gray)*.21,wet*.82);
                    half cut=weather.a*(1-wet);
                    c=lerp(c,half3(.16,.155,.14),smoothstep(.09,.74,cut)*.46);
                    #if defined(_SUNLIT_CANAL)
                    #if defined(SHADER_API_D3D11)
                    half exposed=1-wet;
                    #endif
                    float2 axis=abs(diagonal);
                    UNITY_BRANCH if(axis.y<13 && axis.x<155)
                    {
                        float crossing=1-smoothstep(16,29,axis.x);
                        float width=lerp(9.64,10.49,crossing);
                        half margin=lerp(2.15,.16,crossing);
                        float d=axis.y+(1-crossing)*(.74*(land.g-.5)+.49*(fleck-.5));
                        half paving=(1-smoothstep(width-margin,width+margin,d))*(1-smoothstep(123,155,axis.x));
                        c=lerp(c,naveFloor(diagonal,pixel,land,fleck,sun),paving);
                        #if defined(SHADER_API_D3D11)
                        exposed=lerp(exposed,1,paving);
                        #endif
                    }
                    #if defined(SHADER_API_D3D11)
                    // Fade out before the overview. Keep open water, inlays, fog,
                    // and deep cast shadows clear of the fine surface layer.
                    half strength=exposed*(1-smoothstep(.065,.17,pixel));
                    strength*=1-.82*smoothstep(.01,.08,detail.b);
                    c+=tideSurfaceDetail(p,land.gb,lawn*(1-road))*strength*saturate(c.g*3);
                    #endif
                    #endif
                }
                if(_Extent.w>.5)c=ReedLighting(c,i.fogUV);
                if(_SkyLight>.5)
                {
                    half3 light=lerp(half3(.755,.84,.951),half3(1.094,1.056,1.016),i.color.a);
                    c=c*light+half3(.042,.026,.005)*i.color.a;
                }
                #if !defined(_SUNLIT_CANAL)
                // Terrain and flowerbeds sample the same world-space mask as
                // the minimap. The existing team fog composites over both.
                UNITY_BRANCH if(_CoverP0>.5)
                {
                    fixed4 cover=tex2D(_CoverMapP0,i.fogUV);
                    if(_CoverP0>1.5)
                    {
                        if(cover.a>.35 && cover.r>=cover.g)clip(-1);
                    }
                    else c=lerp(c,cover.rgb,cover.a);
                }
                #endif
                fixed4 fog = tex2D(_Vision,i.fogUV);
                return fixed4(lerp(c,fog.rgb,fog.a*_FogEnabled),1);
            }
            ENDCG
        }
    }
}

