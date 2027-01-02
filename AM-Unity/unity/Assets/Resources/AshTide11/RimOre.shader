Shader "Ash/Tide Rim Ore" {
 Properties { _Vision("Team Vision",2D)="black"{} _Night("Night",Range(0,1))=0 }
 SubShader {
  Tags {"Queue"="Geometry+3" "RenderType"="Opaque"}
  Pass {
   Cull Off
   ZWrite On
   CGPROGRAM
   #pragma target 3.0
   #pragma vertex vert
   #pragma fragment frag
   #include "UnityCG.cginc"
   struct InputData { float4 vertex:POSITION; float3 normal:NORMAL; float4 st:TEXCOORD0; };
   struct Interp { float4 pos:SV_POSITION; float3 p:TEXCOORD0; float3 n:TEXCOORD1; float4 st:TEXCOORD2; };
   sampler2D _Vision;
   float _Night;
   Interp vert(InputData v) {
     Interp i;
     i.pos=UnityObjectToClipPos(v.vertex);
     i.p=mul(unity_ObjectToWorld,v.vertex).xyz;
     i.n=UnityObjectToWorldNormal(v.normal);
     i.st=v.st;
     return i;
   }
   float hash21(float2 p) {
     float3 p3=frac(p.xyx*float3(.1031,.1030,.0973));
     p3+=dot(p3,p3.yzx+33.33);
     return frac((p3.x+p3.y)*p3.z);
   }
   float noise2(float2 p) {
     float2 cell=floor(p), f=frac(p);
     f=f*f*(3.-2.*f);
     return lerp(lerp(hash21(cell),hash21(cell+float2(1,0)),f.x),
                 lerp(hash21(cell+float2(0,1)),hash21(cell+1.),f.x),f.y);
   }
   float jagged(float t,float seed) {
     return lerp(hash21(float2(floor(t),seed)),hash21(float2(floor(t)+1,seed)),frac(t))-.5;
   }
   float4 frag(Interp i):SV_Target {
     float3 V=float3(0,.82904,-.55919);
     float3 N=normalize(i.n);
     N*=dot(N,V)<0?-1.:1.;
     float2 st=i.st.xy;
     // Small jungle shards need a slightly wider hot seam at battle-camera scale.
     float small=step(i.st.z,0.);
     float seed=abs(i.st.z);
     float h=saturate(st.y);
     float a=frac(st.x);
     float id=floor(st.x);
     float face=hash21(float2(id,floor(seed*3.)));
     float2 q=i.p.xy*.73+i.p.z*float2(.7,.35);
     float grain=noise2(q*7.1)*.21+noise2(q*2.0)*.34+noise2(q*.79)*.45;
     float3 L=normalize(float3(-.65,.79,-.34));
     float light=saturate(dot(N,L));
     float sky=saturate(dot(N,normalize(float3(.27,.62,.78))));
     float fres=pow(1.-abs(dot(N,V)),3.);
     float streak=noise2(float2(st.x*34+st.y*1.2,st.y*6.)+seed);
     float band=noise2(float2(st.x*11,st.y*4)+seed);
     float gradient=.44+.56*smoothstep(.0,.65,h);
     float shine=pow(saturate(dot(N,normalize(L+V))),12.);
     float3 color=float3(.038,.052,.068);
     color+=float3(.195,.218,.26)*(.92*light*light+.39*sky+.29*face+.07);
     color+=float3(.27,.39,.50)*(.61*fres+.35*shine+.24*pow(sky,6.));
     color*=gradient*(.58+.31*band+.30*grain+.18*streak);
     float w=clamp(fwidth(st.x),.003,.23);
     float edge=min(a,1.-a);
     float glint=(1.-smoothstep(.0,.008+.86*w,edge))*(.28+.72*grain);
     color+=glint*float3(.41,.52,.59)*(.17+.54*light+.58*sky+.48*h)*gradient;
     float polish=pow(saturate(band*.39+streak*.7+.1),6.);
     color+=polish*float3(.052,.080,.083)*gradient*(light+.35);
     // Narrow torn inclusions, intermittent along a cleavage plane.
     float track=seed+id*6.8;
     float waist=.2+.54*face+.28*jagged(st.y*5.,track)+.14*jagged(st.y*13.,track)+.051*jagged(st.y*37.,track);
     float vein=abs(a-waist);
     float cut=st.y-.39+.21*face;
     float spur=abs(a-waist+cut*1.75)+max(0.,-cut)*4.+max(0.,cut-.23)*4.;
     vein=min(vein,spur+.007);
     color*=1.+.105*small;
     float live=smoothstep(.34-.12*small,.75-.16*small,face)*saturate(i.st.w*1.30);
     live*=1.-smoothstep(.18+face*.17+.11*small,.43+face*.32+.06*small,h);
     live*=smoothstep(.25,.62,noise2(float2(st.y*14.,track))+grain*.18);
     float core=(1.-smoothstep(.005,.019+w*.75+.012*small,vein))*min(1.,(.032+.027*small)/w);
     float glow=exp2(-vein*(16.-4.*small));
     color+=live*(float3(1.39,.59,.12)*core+float3(.67,.114,.012)*glow);
     color+=float3(.30,.075,.008)*(1.-smoothstep(.0,.26,h))*grain*i.st.w;
     if(i.st.w<0.) {
       color=lerp(float3(.07,.08,.09),float3(.39,.435,.39),.56*light+.29*face+.15*sky);
       color*=(.50+.66*grain)*(.56+.44*h);
       color+=float3(.12,.122,.12)*glint*light;
     }
     color=lerp(color,color*float3(.59,.73,.98)+float3(.012,.048,.116)*(fres+.5*sky+glint),_Night);
     half4 veil=tex2D(_Vision,saturate(i.p.xz/296.+.5));
     return float4(lerp(color,veil.rgb,veil.a),1);
   }
   ENDCG
  }
 }
}
