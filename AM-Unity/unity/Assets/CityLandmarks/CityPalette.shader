Shader "Ash/City enamel and limestone"
{
    Properties
    {
        _District ("District wear and shade",2D) = "black" {}
        _DefenceHover ("Target highlight",Float) = 0
        _TideDusk ("Ash Tide moonlight",Float) = 0
        _Tideworks ("Fallen cathedral",Float) = 0
        _ArcadeLight ("Lantern light",2D) = "black" {}
        _Vision ("Team visibility", 2D) = "black" {}
        _Extent ("Map half extents", Vector) = (128,128,0,0)
        _FogEnabled ("Runtime fog", Float) = 0
    }
    SubShader
    {
        Tags {"RenderType"="Opaque"}
        Cull Off
        Pass
        {
            CGPROGRAM
            #pragma target 3.0
            #pragma multi_compile_instancing
            #pragma vertex vert
            #pragma fragment frag
            #include "UnityCG.cginc"
            #include "ReedLane.cginc"
            #include "HeroClearance.cginc"
            sampler2D _Vision, _District;
            float4 _Extent;
            half _FogEnabled,_Tideworks,_DefenceHover,_TideDusk;
            struct ModelVertex {
                float4 pos:POSITION;
                float3 normal:NORMAL;
                fixed4 color:COLOR;
                UNITY_VERTEX_INPUT_INSTANCE_ID
            };
            struct Varyings {
                float4 pos:SV_POSITION;
                float3 local:TEXCOORD0;
                float3 world:TEXCOORD1;
                half3 normal:TEXCOORD2;
                half3 localNormal:TEXCOORD3;
                fixed4 color:COLOR;
            };
            Varyings vert(ModelVertex v)
            {
                UNITY_SETUP_INSTANCE_ID(v);
                Varyings o;
                o.local=v.pos.xyz;
                o.world=mul(unity_ObjectToWorld,v.pos).xyz;
                if(_Extent.w>.5)MoveMidShoulder(o.world,_Extent.w);
                o.pos=UnityWorldToClipPos(o.world);
                o.normal=UnityObjectToWorldNormal(v.normal);
                o.localNormal=v.normal;
                o.color=v.color;
                return o;
            }
            fixed4 frag(Varyings i, fixed facing : VFACE):SV_Target
            {
                if(_FogEnabled>.5 && _Extent.w!=2)FadeHeroCover(i.world,i.pos.xy);
                half3 n=normalize(i.normal)*(facing>0?1:-1);
                half3 sun=normalize(half3(-1.22,1,-.82));
                half light=saturate(dot(n,sun));
                half sky=.5+.5*n.y;
                fixed3 color=i.color.rgb*(half3(.54,.615,.694)+.17*sky+light*half3(.53,.39,.244));
                // Only limestone facade vertices carry the ashlar mask in their alpha.
                float faceWeight=i.color.a*(1-smoothstep(.25,.62,abs(i.localNormal.y)));
                float horizontal=abs(i.localNormal.x)>abs(i.localNormal.z)?i.local.z:i.local.x;
                float row=i.local.y/.37;
                float2 grid=float2(horizontal/1.03+.5*fmod(floor(row),2),row);
                float2 seam=abs(frac(grid+.5)-.5);
                float2 aa=max(fwidth(grid),.008);
                float2 joint=1-smoothstep(float2(.008,.012),float2(.008,.012)+aa,seam);
                float fade=1-smoothstep(.15,.58,max(aa.x,aa.y));
                color*=1-.16*max(joint.x,joint.y)*faceWeight*fade;
                float grain=sin(3.7*horizontal+sin(4*i.local.y)+.6*sin(13*horizontal));
                color+=grain*.014*faceWeight;
                // Skylight cools the shaded stone while the sun picks up the
                // gilded profiles. Warm marble and painted metal share a mesh.
                half warm=saturate((i.color.r-i.color.b)*4);
                color+=half3(.067,.029,.008)*warm*light;
                color*=1-.064*saturate(1.35-i.world.y)*i.color.a;
                half3 h=normalize(sun+normalize(_WorldSpaceCameraPos.xyz-i.world));
                half glint=pow(saturate(dot(n,h)),24)*(.028+.047*(1-i.color.a));
                color+=glint*half3(1,.94,.84);
                float2 uv=.5+.5*i.world.xz/_Extent.xy;
                if(_Extent.w>.5)
                {
                    if(_Tideworks>.5)
                    {
                        half4 field=tex2D(_District,uv);
                        float2 drift=uv*3.83+i.world.y*float2(.014,.009);
                        half2 grit=tex2D(_District,abs(frac(drift*.5)*2-1)).gb;
                        half foot=saturate(.87-.17*i.world.y);
                        half stain=saturate((field.g-.5)*1.25+foot*.73+(grit.x-.5)*.76);
                        color*=lerp(half3(1.05,1.02,1),half3(.71,.83,.76),stain);
                        color*=1+(grit.y-.5)*.36+(grit.x-.5)*.19-field.r*foot*.28;
                        half l=dot(color,half3(.23,.63,.14));
                        half patina=saturate((grit.y-.35)*1.2+(field.g-.49)*.83);
                        half foliage=smoothstep(.02,.23,color.g-color.r);
                        color=lerp(color,l*half3(1.01,.99,.98),.17+foliage*.36);
                        color*=1-(.29*patina+.18)*smoothstep(.46,.95,l);
                        color*=1-.22*foliage;
                        half cut=field.a*saturate(1.23-i.world.y*.64);
                        color=lerp(color,half3(.16,.155,.14),smoothstep(.09,.74,cut)*.46);
                    }
                    color=ReedLighting(color,uv);
                    // Existing lit glass, plus the sentinel's brushed armour and crystal.
                    if(abs(i.color.a-.5)<.01)color=i.color.rgb;
                    if(_Tideworks>.5 && _Extent.w==2)
                    {
                        if(abs(i.color.a-.25)<.01){
                            half spec=pow(saturate(dot(n,h)),28);
                            color=i.color.rgb*(.33+.34*sky+.36*light)+half3(.34,.33,.30)*spec;
                        }
                        if(abs(i.color.a-.75)<.01){
                            half edge=1-saturate(dot(n,normalize(_WorldSpaceCameraPos.xyz-i.world)));
                            color=i.color.rgb*(.87+.24*light)+.18*edge*edge+.36*pow(saturate(dot(n,h)),12);
                        }
                    }
                }
                if(_TideDusk>.5 && abs(i.world.x+i.world.z)>137.)
                {
                    // Cool the pale marble, retaining the saturated gem, the
                    // enamel and the gilded rim. Only Tide's copy opts in.
                    half3 pigment=i.color.rgb;
                    half chroma=max(pigment.r,max(pigment.g,pigment.b))-min(pigment.r,min(pigment.g,pigment.b));
                    half stone=(1.-smoothstep(.09,.33,chroma))*smoothstep(.23,.74,pigment.g);
                    half core=smoothstep(211.,223.,abs(i.world.x+i.world.z));
                    half3 moon=lerp(half3(.76,.83,.97),half3(.56,.636,.772),core);
                    color*=lerp(half3(.94,.947,.976),moon,stone);
                    half foot=smoothstep(.22,3.3,i.world.y);
                    color*=1.-stone*core*(.43-.54*foot);
                    half3 glow=i.world.x>0.?half3(.23,.065,.042):half3(.019,.11,.256);
                    color+=stone*core*foot*glow*(.49+.51*sky);
                }
                if(_DefenceHover>.5){
                    half rim=1-saturate(dot(n,normalize(_WorldSpaceCameraPos.xyz-i.world)));
                    color=lerp(color,half3(.56,.89,1),.21+.78*rim*rim);
                }
                fixed4 fog=tex2D(_Vision,uv);
                return fixed4(lerp(color,fog.rgb,fog.a*_FogEnabled),1);
            }
            ENDCG
        }
    }
}
