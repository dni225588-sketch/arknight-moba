Shader "Ash/Tide Rim Scree" {
 Properties { _Vision("Team Vision",2D)="black"{} }
 SubShader {
  Tags {"Queue"="Geometry+1" "RenderType"="Transparent"}
  Pass {
   Blend SrcAlpha OneMinusSrcAlpha
   Cull Off
   ZWrite Off
   CGPROGRAM
   #pragma vertex vert
   #pragma fragment frag
   #include "UnityCG.cginc"
   struct app {float4 vertex:POSITION; float4 uv:TEXCOORD0;};
   struct vary {float4 pos:SV_POSITION; float4 uv:TEXCOORD0;float2 xz:TEXCOORD1;};
   sampler2D _Vision;
   vary vert(app v) { vary i; i.pos=UnityObjectToClipPos(v.vertex); i.uv=v.uv; i.xz=v.vertex.xz; return i; }
   fixed4 frag(vary i):SV_Target{
     float d=length(i.uv.xy);
     float fade=1.-smoothstep(.12,1.,d);
     half4 veil=tex2D(_Vision,saturate(i.xz/296.+.5));
     return fixed4(lerp(half3(.026,.031,.047),veil.rgb,veil.a),fade*i.uv.z);
   }
   ENDCG
  }
 }
}
