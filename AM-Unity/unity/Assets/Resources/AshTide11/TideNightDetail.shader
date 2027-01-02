Shader "Ash/Tide Night Details" {
 Properties {
  _Vision("Team Vision",2D)="black"{}
  _WriteDepth("Depth",Int)=0
  _PreviewTime("Editor clock",Float)=-1
 }
 SubShader {
  Tags {"Queue"="Transparent-260" "RenderType"="Transparent"}
  Pass {
   Cull Off
   ZWrite [_WriteDepth]
   Blend SrcAlpha OneMinusSrcAlpha
   CGPROGRAM
   #pragma target 3.0
   #pragma vertex vert
   #pragma fragment frag
   #include "UnityCG.cginc"
   struct vtx {float4 pos:POSITION; float2 st:TEXCOORD0; fixed4 col:COLOR;};
   struct data {float4 pos:SV_POSITION; float2 p:TEXCOORD0; half4 col:COLOR;};
   sampler2D _Vision;
   float _PreviewTime;
   data vert(vtx v){
     data o;
     float t=_PreviewTime<0?_Time.y:_PreviewTime;
     float phase=dot(v.pos.xz,float2(.75,.44));
     if(v.st.x<0.){
       float drift=.11*v.pos.x+.12*v.pos.z+t*.84;
       v.pos.x+=.34*sin(drift)+.08*sin(t*2.2+phase)*(-v.st.x);
       v.pos.z+=.24*cos(drift*1.61);
     }
     v.pos.x+=.081*sin(phase+t*1.6)*v.st.x;
     v.pos.y+=.039*cos(phase+t*1.21)*v.st.x;
     o.pos=UnityObjectToClipPos(v.pos);
     o.p=v.pos.xz;
     o.col=v.col;
     o.col.rgb*=1.+v.st.y*(.048+.098*sin(.7*phase+t*1.85));
     return o;
   }
   fixed4 frag(data i):SV_Target{
     half4 veil=tex2D(_Vision,saturate(i.p/296.+.5));
     return half4(lerp(i.col.rgb,veil.rgb,veil.a),i.col.a);
   }
   ENDCG
  }
 }
}
