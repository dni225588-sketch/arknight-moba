#ifndef ASH_TIDE_MEADOW
#define ASH_TIDE_MEADOW
float _Meadow;
sampler2D _MoonGrass, _Soil;

// Where the side lane turns, the original stone-to-turf border jumps by
// a few metres. Feather the two banks of that seam in the night pass only.
float3 vergePigment(float2 p, float3 tex)
{
    float2 side=p.x>p.y?p:-p;
    float level=clamp(log2(max(.001,fwidth(p.x)*23.81)),0.,4.);
    float offset=side.y+82.;
    float span=(1.-smoothstep(4.,10.,abs(side.x-121.)))*(1.-smoothstep(.05,2.2,abs(offset)));
    if(span>0.)
    {
        float2 uv=(float2(side.x,-82.-offset)*(p.x>p.y?1.:-1.))/344.+.5;
        float3 other=tex2Dlod(_Soil,float4(uv,0,level)).rgb;
        tex=lerp(tex,other,span*.5);
    }
    return tex;
}

// Use albedo at two scales to tell grass from worn soil. The base texture
// also contains projected tree crowns. The wall mask leaves them in shade.
float3 moonGarden(float2 p, float3 c, float3 tex, float l, float4 coast, float lane, float depth)
{
    float2 uv=p/344.+.5;
    float3 soil=tex2Dlod(_Soil,float4(uv,0,4.42)).rgb;
    float2 field=tex2Dlod(_MoonGrass,float4(uv,0,2.2)).rg;
    float2 axis=float2(.84*p.x-.54*p.y,.54*p.x+.84*p.y);
    float billow=swell(axis*float2(.097,.158)+11.2);
    float patchy=swell(axis*float2(.53,.86)+1.83*billow);
    float2 detail=tex2D(_MoonGrass,(p+float2(.42*billow,.15*patchy))/58.).ba;
    float tuft=detail.x-.485;
    float variation=(billow-.5)*.39+(patchy-.5)*.24+tuft*.26;

    // The central gate reaches farther than the two flanks. Preserve steps
    // and the original bronze inlays while grading the stone across the lip.
    float2 local=p.x+p.y>0.?p:-p;
    float2 v=128.-local;
    float diag=saturate(2.*v.x*v.y/max(dot(v,v),.1));
    float edge=length(v)-77.6-10.5*diag*diag;
    float gate=(1.-smoothstep(7.,13.,lane))*(1.-smoothstep(2.,13.,abs(edge)));
    float court=1.-smoothstep(-4.,6.+gate*6.,edge+variation*8.);
    float damp=smoothstep(-44.,-2.,edge+variation*25.);
    float exposed=smoothstep(.29,.59,l);
    float3 slate=float3(.015,.024,.052)+float3(.255,.333,.488)*(.64*l+.93*l*l);
    slate*=1.-.24*damp+variation*.33;
    float3 sky=lerp(float3(.026,.053,.086),float3(.06,.044,.093),billow);
    slate+=sky*exposed*(.42+variation*1.4);
    float inlay=smoothstep(.013,.105,tex.r-tex.g)*smoothstep(.31,.59,l);
    slate=lerp(slate,float3(.57,.507,.387)*(.39+.68*l),inlay*.79);
    c=lerp(c,slate,court*smoothstep(.17,.41,l));
    c+=float3(.023,.043,.061)*gate*smoothstep(.31,.47,l)*(1.-smoothstep(.49,.6,l));
    float2 core=p-(p.x+p.y>0.?float2(116.82,116.4):float2(-117.027,-115.094));
    float3 reflection=p.x+p.y>0.?float3(.14,.046,.064):float3(.021,.096,.192);
    c+=reflection*exp2(-dot(core,core)*.008)*(.73+variation)*exposed;
    c*=1.-field.g*.69;

    float land=(1.-smoothstep(-4.3,-.35,depth))*(1.-smoothstep(125.,139.,max(abs(p.x),abs(p.y))));
    float3 pigment=lerp(soil,tex,.52);
    float green=min((pigment.g-pigment.r)*1.15,pigment.g-pigment.b);
    float lawn=smoothstep(.018,.106,green+variation*.046+tuft*.043);
    float light=smoothstep(.17,.458,l);
    float cover=land*smoothstep(6.8,12.,lane)*(1.-.87*field.r)*(1.-.53*coast.g);
    float grass=lawn*smoothstep(.126,.32,l)*cover*smoothstep(-3.,6.,edge);
    grass*=.89+.11*patchy;
    float moss=smoothstep(.32,.89,coast.r)*court*(1.-smoothstep(2.,7.,abs(edge)));
    // Patches of pale moss enter the corners of the ramparts.
    float skirt=1.-smoothstep(1.,8.,abs(edge+3.5+variation*13.));
    float fringe=max(moss,skirt*.77)*smoothstep(8.,15.,lane);
    grass+=fringe*smoothstep(.28,.57,l)*smoothstep(.31,.82,patchy+.13*billow+.6*tuft)*land*.51;
    float3 blue=lerp(float3(.186,.263,.452),float3(.298,.454,.59),saturate(.16+billow*.86+variation*.48));
    float3 silver=blue*(.34+.79*light+variation*.62);
    silver+=float3(.25,.32,.364)*max(-.14,tuft)+float3(.275,.356,.41)*detail.y*(.43+light);
    c=lerp(c,silver,saturate(grass*.93));
    return c;
}
#endif
