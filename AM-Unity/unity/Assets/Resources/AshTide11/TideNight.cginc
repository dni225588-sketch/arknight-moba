#ifndef ASH_TIDE_NIGHT
#define ASH_TIDE_NIGHT
float _Night,_PreviewTime;
sampler2D _Coast,_Waterline;

float tideHash(float2 p) {
    float3 q=frac(p.xyx*float3(.1031,.1030,.0973));
    q+=dot(q,q.yzx+33.33);
    return frac((q.x+q.y)*q.z);
}
float swell(float2 p) {
    float2 u=floor(p), v=frac(p);
    v=v*v*(3.-2.*v);
    return lerp(lerp(tideHash(u),tideHash(u+float2(1,0)),v.x),
                lerp(tideHash(u+float2(0,1)),tideHash(u+1.),v.x),v.y);
}
float spray(float2 p,float t) {
    float2 cell=floor(p);
    float r=tideHash(cell);
    float2 d=frac(p)-.15-.7*float2(tideHash(cell+16.4),tideHash(cell-91.));
    float w=dot(d,d);
    float pulse=.61+.39*sin(r*73.+t*(.7+2.*r));
    return smoothstep(.66,1.,r)*pulse*(exp2(-w*162.)+.19*exp2(-w*22.));
}


// Under a low night sky the rocky inlet picks up long, dim reflections. The
// breaking waves and the slower return current are tied to the baked coast.
float3 inlet(float2 p,float t,float depth,float3 rock,float3 tex,
             float2 bend,float n,float curl,float grit,float grain,float stars) {
    float2 swellUV=p*float2(.23,.43)+bend*.94;
    float slow=swell(swellUV+float2(.061,-.137)*t);
    float tau=dot(p,float2(.21,.26))+1.09*t+slow*2.;
    float pull=sin(tau);
    float wind=swell(float2(p.x*.22,p.y*.73)+float2(bend.y+.073*t,slow+.099*t));
    float2 q=p+bend*.8+float2(.21*wind,.53*curl+.12*sin(p.x*.66+.65*t+p.y*.34));
    float r=swell(float2(q.x*.54,q.y*1.79)+wind*1.21+float2(.15,.29)*t);
    float fleck=swell(float2(q.x*1.27,q.y*5.39)+slow*1.43+float2(.23,-.41)*t);
    float ripple=.52*r+.37*fleck+grit*.11;
    float dust=smoothstep(.55,.93,ripple);
    float3 water=float3(.019,.039,.092)+tex*float3(.27,.206,.218);
    water+=lerp(float3(.048,.052,.115),float3(.024,.089,.111),wind)*(.22+slow*.53+curl*.3);
    water+=float3(.037,.056,.093)*dust*(.61+n);
    // Additional reflected sky colour is visible only along a fractured swath.
    float sky=smoothstep(.46,.83,n*.52+slow*.26+wind*.22);
    water+=float3(.117,.061,.165)*sky*(.21+ripple);
    water+=float3(.32,.45,.63)*stars*(.15+sky*.51);
    float cluster=swell(p*.17+slow*.29);
    float milky=exp2(-abs(1.3*sin(.35*p.x)+p.y+.54*p.x-10.*sign(p.y))*.34);
    water+=float3(.069,.049,.141)*milky*(.46+cluster);
    water+=float3(.98,.63,.71)*milky*spray(p*3.11+9.,t*.61)*smoothstep(.28,.82,cluster);

    float turbulence=(grit-.5)*.56+(grain-.5)*.19;
    float runup=.46+.38*pull+.69*slow+.5*wind+1.07*bend.y;
    float s=depth-runup+turbulence;
    float surge=smoothstep(.31,.84,curl*.32+n*.39+slow*.29+pull*.11);
    float spread=.51+1.21*surge;
    float pool=exp2(-abs(s)*.39/spread);
    float fringe=exp2(-abs(s)*1.36/spread);
    float rip=abs(s-.91-.6*wind+pull*.27+grit*.25);
    float lace=exp2(-abs(s)*5.1)+.48*exp2(-rip*6.6)+.23*exp2(-abs(rip-1.47)*6.)*surge;
    float brine=saturate((.25+.97*surge)*(.47+wind*.44+ripple*.41));
    water+=float3(.037,.126,.307)*pool*brine;
    water+=float3(.061,.273,.339)*fringe*brine*(.38+.69*ripple+.38*grit);
    water+=float3(.094,.178,.253)*dust*pool*(.34+surge);
    float broken=smoothstep(.29,.79,.42*grit+.58*grain);
    float lacelet=smoothstep(.64,.94,grain*.67+.33*fleck)*fringe;
    water+=float3(.34,.49,.57)*(lace*broken+.64*lacelet)*(.14+surge);
    water+=float3(.58,.82,.99)*stars*(.21+1.36*fringe)*pool;

    // Let the wet edges take a little of the sea colour. Keep the reef itself dark.
    rock+=float3(.018,.075,.143)*exp2(-abs(depth)*.49)*(.26+surge)*(.58+curl);
    float cover=smoothstep(-.21,.33,depth+turbulence*.57);
    float3 col=lerp(rock,water,cover);
    // Two actual mooring lamps on the north and south banks of the inlet.
    float2 lamp=p.x<0?float2(-36.,49.):float2(36.,-48.);
    float2 dv=p-lamp;
    float gap=abs(dv.x+.87*(wind-.5)+1.05*(ripple-.5));
    float streak=exp2(-gap*1.15-abs(dv.y)*.091)*smoothstep(.41,.82,ripple);
    col+=float3(.87,.537,.209)*streak*cover;
    return col;
}

#include "TideMeadow.cginc"

float3 tideColor(float2 p, float3 tex, float2 uv) {
    if(_Meadow>.5) tex=vergePigment(p,tex);
    float t=_PreviewTime<0?_Time.y:_PreviewTime;
    float l=dot(tex,float3(.24,.61,.15));
    float2 k=p*.108;
    float2 bend=float2(swell(k+.012*t),swell(k.yx*1.22-42.+.014*t))-.5;
    float n=swell(p*.053+bend*.3);
    float curl=swell(p*.36+bend*1.6+float2(.024,-.033)*t);
    float grit=swell(p*1.51+bend*3.+curl*.68+float2(.013,.058)*t);
    float grain=swell(p*5.61+grit*1.7);
    float4 coast=tex2D(_Coast,p/344.+.5);
    float2 shore=tex2D(_Coast,(p+bend*1.23+(grit-.5)*.49)/344.+.5).rg;
    float waterDepth=tex2D(_Waterline,p/232.+.5).r*25.5-8.;
    float greenery=smoothstep(.026,.147,tex.g-tex.r);
    float stone=smoothstep(.19,.56,l);
    float3 ambient=lerp(float3(.371,.388,.526),float3(.218,.367,.431),greenery);
    float3 c=float3(.012,.017,.044)+ambient*(l*.57+1.28*l*l);
    c+=float3(.027,.033,.062)*(.43+curl*.27+n*.44)*l;
    c+=float3(.048,.011,.054)*n*n*(.38+stone);

    // Long, uneven ribbons of reflected light run parallel to the actual
    // minion routes. Keep the tile centres and the chamfered edges legible.
    float d=(1.-coast.b)*28.;
    if(_Meadow>.5) c=moonGarden(p,c,tex,l,coast,d,waterDepth);
    float u=(p.x+p.y)*.79;
    float broad=swell(float2(u*.046,d*.12)+bend*.92+float2(.016*t,0.));
    float stream=swell(float2(u*.172,d*.53)+bend*.63+float2(-.066,.039)*t);
    float weave=swell(float2(u*.42,d*1.94)+float2(curl,stream)*1.49+float2(-.165,.02)*t);
    float s=d-7.72+bend.x*2.75+bend.y*1.41+(stream-.5)*1.65+.49*(weave-.5)+.28*(grit-.5);
    s+=.32*sin(.47*u+.78*t+bend.y*3.1);
    float tide=1.-smoothstep(183.,222.,abs(p.x+p.y));
    float energy=smoothstep(.23,.83,.42*broad+.22*stream+.36*n);
    float wash=exp2(-.24*abs(s));
    float rim=exp2(-1.28*abs(s));
    float lit=tide*(.16+.91*energy)*(.68+.42*weave)*(1.-.66*shore.g)*(1.-.29*shore.r);
    float sparks=exp2(-abs(s)*6.4)+.54*exp2(-abs(s+.75+.7*stream)*6.9);
    float grating=smoothstep(.36,.84,weave*.47+.32*grit+.21*grain);
    float lane=(1.-smoothstep(9.,20.,d))*tide;
    float stars=spray(p*1.66,t)+.63*spray(p*3.63+27.,t*.78);
    c+=float3(.014,.042,.095)*lane*(.31+.66*energy)*(.49+1.4*l);
    c+=float3(.023,.119,.272)*wash*lit*(.24+1.44*l);
    c+=float3(.041,.154,.226)*rim*lit*(.22+.56*weave+.76*grating);
    c+=float3(.154,.322,.391)*(sparks+.29*rim)*lit*grating;
    c+=float3(.39,.68,.98)*stars*(.044+lit*(wash*.25+rim*.85));
    // Muted grazing light on exposed wall caps, darker between the pines.
    float wall=shore.r*shore.r*(.16+.84*curl);
    float tideLine=smoothstep(.64,.99,shore.r)*smoothstep(.38,.85,curl*.39+grit*.61);
    c+=float3(.045,.118,.188)*wall*(.25+1.8*l)*(.48+lane*.71);
    c+=float3(.091,.159,.206)*tideLine*(.31+lane*.46);
    c+=float3(.023,.101,.131)*shore.g*(.18+.68*grit);
    if(waterDepth>-7.9) c=inlet(p,t,waterDepth,c,tex,bend,n,curl,grit,grain,stars);
    c+=float3(.33,.155,.049)*coast.a*(.34+l+.18*curl);
    return c;
}
#endif
