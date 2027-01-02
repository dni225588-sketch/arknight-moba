Shader "Ash/Tide Canopy" {
 Properties {
   _Vision("Team Vision",2D)="black"{}
   _PreviewTime("Editor clock",Float)=-1
 }
 SubShader {
  Tags {"Queue"="Geometry+92" "RenderType"="Opaque"}
  Pass {
   Cull Off
   ZWrite On
   Blend SrcAlpha OneMinusSrcAlpha
   CGPROGRAM
   #pragma target 3.5
   #pragma vertex vert
   #pragma fragment frag
   #include "UnityCG.cginc"
   struct V {float4 p:POSITION; float3 n:NORMAL; float4 st:TEXCOORD0; float2 shadow:TEXCOORD1; half4 c:COLOR;};
   struct I {
      float4 p:SV_POSITION;
      float3 coordW:TEXCOORD0;
      half3 n:TEXCOORD1;
      float4 st:TEXCOORD2;
      half2 bake:TEXCOORD3;
      half4 c:COLOR;
   };
   float _PreviewTime;
   sampler2D _Vision;

   // Isotropic tissue in object space. Frequencies are per metre, independent
   // of the sizes of the leaves. No polar angle, converging UVs or pole.
   float rand3(float3 p) {
     p=frac(p*float3(.11369,.13787,.10921));
     p+=dot(p,p.yzx+19.19);
     return frac((p.x+p.y)*p.z);
   }
   float3 noise3(float3 p) {
     p=frac(p*float3(.1031,.103,.0973));
     p+=dot(p,p.yxz+33.33);
     return frac((p.xxy+p.yxx)*p.zyx);
   }
   float noiseAt(float3 p) {
     float3 f=frac(p),k=floor(p);
     f=f*f*(3.-2.*f);
     float2 z=lerp(
        lerp(float2(rand3(k),rand3(k+float3(0,0,1))),
             float2(rand3(k+float3(1,0,0)),rand3(k+float3(1,0,1))),f.x),
        lerp(float2(rand3(k+float3(0,1,0)),rand3(k+float3(0,1,1))),
             float2(rand3(k+float3(1,1,0)),rand3(k+1.)),f.x),f.y);
     return lerp(z.x,z.y,f.z);
   }
   float2 cells(float3 p) {
     float3 k=floor(p);
     float3 q=frac(p);
     float nearest=5,second=5;
     [unroll] for(int x=-1;x<=1;x++)
     [unroll] for(int y=-1;y<=1;y++)
     [unroll] for(int z=-1;z<=1;z++){
       float3 step3=float3(x,y,z);
       float3 d=step3+.17+.66*noise3(k+step3)-q;
       float d2=dot(d,d);
       second=min(second,max(nearest,d2));
       nearest=min(nearest,d2);
     }
     return sqrt(float2(nearest,second));
   }
   I vert(V v){
     I o;
     o.coordW=v.p.xyz;
     float t=_PreviewTime<0?_Time.y:_PreviewTime;
     float phase=dot(v.p.xyz,float3(.51,.26,.39));
     float sway=v.st.z==3?0:v.st.y*v.st.y;
     v.p.y+=.041*sway*sin(.91*t+phase);
     v.p.x+=.021*sway*cos(.67*t+phase);
     o.p=UnityObjectToClipPos(v.p);
     o.n=v.n;
     o.st=v.st;
     o.bake=v.shadow;
     o.c=v.c;
     return o;
   }
   half4 frag(I i):SV_Target{
     float3 p=i.coordW;
     float2 xz=p.xz+float2(0,p.y*.6745085);
     float kind=i.st.z;
     float3 N=i.n*rsqrt(max(.0001,dot(i.n,i.n)));
     float3 E=float3(0,.82904,-.55919),L=normalize(float3(-.68,1,.32));
     N*=dot(N,E)<0?-1.:1.;
     float3 pos=p+float3(173,41.5,152);
     float spot=noiseAt(pos*1.18);
     float stroke=noiseAt(pos*3.4+spot);
     float fine=noiseAt(pos*10.7+stroke);
     float pigment=noiseAt(pos*.47+spot*.33);
     float light=saturate(dot(N,L));
     float hemi=.5+.5*N.y;
     float rim=pow(1.-saturate(dot(N,E)),2.);
     float sky=saturate(i.bake.x);
     float key=saturate(i.bake.y);
     float sheen=pow(saturate(dot(N,normalize(L+E))),14.);
     float3 baseColor=i.c.rgb;
     float3 scatter=0.;
     float gloss=.5;
     if(abs(kind-3.)>.25) {
        float s=saturate(i.st.y);
        float tint=i.c.g;
        float fragSize=max(length(ddx(p)),length(ddy(p)));
        float micro=1.-smoothstep(.045,.16,fragSize);
        float2 dots=cells(pos*(kind<.5?2.48:4.36)+.36*spot+.23*stroke);
        float partition=(1.-smoothstep(.004,.065,dots.y-dots.x))*(.22+.78*micro);
        float pin=(1.-smoothstep(.07,.23,dots.x));
        float ring=exp2(-abs(dots.x-.31)*22.);
        float stripe=.45*stroke+.35*fine+.2*spot;
        float fold=i.c.b;
        float shore=s+.072*(fine-.5)+.093*(stroke-.5)+.07*(spot-.5);
        float tip=smoothstep(.917,1.,shore);
        float lineGlow=exp2(-abs(shore-.953)*64.);
        float3 ivory=lerp(float3(.9,.58,.27),float3(.65,.8,.75),tint);
        float3 blue=float3(.17,.62,.72);
        if(kind<.5){
           float depth=s+.151*(pigment-.5)+.077*(spot-.5)+.064*(stripe-.5);
           float3 valley=lerp(float3(.024,.083,.206),float3(.121,.066,.228),tint);
           float3 film=lerp(float3(.026,.277,.37),float3(.101,.208,.374),tint);
           float3 lip=lerp(float3(.269,.546,.487),float3(.204,.413,.529),tint);
           baseColor=lerp(valley,film,smoothstep(.19,.79,depth));
           baseColor=lerp(baseColor,lip,smoothstep(.63,.96,depth));
           // Shallow pigment pools, tiny irregular cells and a few new spores.
           float veins=smoothstep(.53,.975,i.st.x+.083*(stroke-.5))*smoothstep(.34,.54,s)*(1.-smoothstep(.79,.954,s));
           baseColor+=float3(.23,.074,.071)*veins*(.25+.75*spot);
           float tissue=smoothstep(.3,.68,.52*spot+.34*stroke+.14*fold);
           baseColor+=float3(.042,.044,.064)*(tissue-.33);
           baseColor+=lerp(float3(.074,.058,.061),float3(.056,.113,.124),s)*
                      (partition*.51+micro*(.54*ring+.87*pin))*(.24+.76*tissue);
           float accent=exp2(-abs(.41+.33*spot-depth)*43.);
           baseColor+=float3(.196,.089,.086)*accent*smoothstep(.39,.82,pigment);
           baseColor=lerp(baseColor,ivory,tip*(.39+.42*stripe));
           float speck=smoothstep(.47,.85,spot*.56+fine*.44)*pin;
           scatter=blue*(.018+.079*partition+.15*speck)*tissue;
           scatter+=ivory*(.096*lineGlow+.11*tip)*(.54+.46*light);
           gloss=.91;
        } else if(kind<1.5 || kind>3.5){
           float canopy=step(3.5,kind);
           float3 shade=lerp(float3(.035,.149,.205),float3(.113,.141,.237),tint);
           float3 enamel=lerp(float3(.193,.432,.448),float3(.34,.343,.492),tint);
           shade=lerp(shade,float3(.049,.176,.194),canopy);
           enamel=lerp(enamel,float3(.274,.405,.344),canopy);
           float growth=saturate(.15+s*.33+.68*(pigment-.25)+.5*(spot-.46)+.11*fold);
           baseColor=lerp(shade,enamel,growth);
           float band=sin((shore*1.14+.08*spot+.035*stroke)*33.);
           baseColor+=float3(.064,.097,.078)*(band*.22+.74*partition+ring*.58*micro);
           baseColor+=float3(.36,.49,.47)*pin*micro*(.35+.61*stroke);
           baseColor=lerp(baseColor,lerp(ivory,float3(.75,.86,.815),.54),tip*.69);
           scatter=float3(.116,.206,.213)*(.14*partition+.47*pin*micro+.43*tip);
           gloss=.29;
        } else {
           baseColor=lerp(float3(.071,.07,.152),float3(.26,.122,.166),smoothstep(.54,.98,s));
           baseColor+=float3(.29,.132,.072)*tip*(.42+.43*spot);
           scatter=float3(.065,.039,.069)*(.31+.56*tip);
           gloss=.35;
        }
        baseColor*=.71+.28*stripe+.16*spot+.126*fold;
     } else {
        baseColor*=.7+.29*stroke+.16*fine+.12*spot;
        gloss=.29;
        scatter=.083*baseColor;
     }
     float diffuse=.21+.23*hemi+.29*sky+.38*key*light;
     float3 c=baseColor*diffuse*(.64+.36*sky);
     c+=float3(.103,.146,.207)*gloss*sheen*key*(.5+.8*stroke);
     c+=float3(.071,.127,.17)*rim*(.38+.62*sky);
     c+=float3(.013,.042,.082)*(.47+.79*sky)*(1.-light);
     c+=scatter*(.44+.56*sky);
     // Warm reflected light at the two inlets, from the existing mooring lamps.
     float2 lamp=xz.x<0?(xz.x<-81?float2(-104.,68.):float2(-36.,50.)):
                       (xz.x>85?float2(103.4,-72.4):float2(36.,-45.8));
     float2 delta=lamp-xz;
     float halo=exp2(-dot(delta,delta)*.062);
     c+=float3(.284,.126,.042)*halo*(.47+.49*stroke)*(.52+.48*sky);
     if(i.c.a<.99)c=i.c.rgb;
     half4 veil=tex2D(_Vision,saturate(xz/296.+.5));
     return half4(lerp(c,veil.rgb,veil.a),i.c.a);
   }
   ENDCG
  }
 }
}
