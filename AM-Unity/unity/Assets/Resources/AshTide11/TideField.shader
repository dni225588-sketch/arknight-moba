Shader "Ash/Tide Field" {
 Properties {
   _MainTex("Terrain",2D)="white"{}
   _Vision("Team Vision",2D)="black"{}
   _CoverMapP0("Brush footprint",2D)="black"{}
   _CoverP0("Playable brush",Float)=0
   _Coast("Shore distances",2D)="black"{}
   _Waterline("Tide reach",2D)="black"{}
   _Night("Night",Range(0,1))=0
   _Meadow("Moonlit grass and slate",Range(0,1))=1
   _MoonGrass("Cover, contact, grass relief and tips",2D)="black"{}
   _Soil("Field pigments",2D)="black"{}
   _PreviewTime("Editor clock",Float)=-1
 }
 SubShader {
  Tags {"Queue"="Geometry" "RenderType"="Opaque"}
  Pass {
   Cull Off
   ZWrite On
   CGPROGRAM
   #pragma target 3.0
   #pragma vertex vert
   #pragma fragment frag
   #include "UnityCG.cginc"
   struct vary {float4 pos:SV_POSITION;float2 uv:TEXCOORD0;float2 xz:TEXCOORD1;};
   sampler2D _MainTex,_Vision,_CoverMapP0;
   float _CoverP0;
   #include "TideNight.cginc"
   vary vert(appdata_base v){vary o;o.pos=UnityObjectToClipPos(v.vertex);o.uv=v.texcoord.xy;o.xz=v.vertex.xz;return o;}
   fixed4 frag(vary i):SV_Target{
     half3 c=tex2D(_MainTex,i.uv).rgb;
     if(_Night>.5)c=tideColor(i.xz,c,i.uv);
     float edge=max(abs(i.xz.x),abs(i.xz.y));
     float2 uv=saturate(i.xz/296.+.5);
     if(_CoverP0>.5)
     {
       half4 mask=tex2D(_CoverMapP0,uv);
       half3 leafy=half3(.052,.12,.174);
       c=lerp(c,c*.68+leafy*step(mask.r,mask.g),mask.a);
     }
     half4 veil=tex2D(_Vision,uv);
     c=lerp(c,veil.rgb,veil.a);
     c=lerp(c,lerp(half3(.071,.125,.151),half3(.021,.034,.077),_Night),smoothstep(146.,171.9,edge)*.98);
     return fixed4(c,1.);
   }
   ENDCG
  }
 }
}
