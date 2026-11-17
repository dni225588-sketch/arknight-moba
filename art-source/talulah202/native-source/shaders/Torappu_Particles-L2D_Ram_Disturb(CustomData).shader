//////////////////////////////////////////
//
// NOTE: This is *not* a valid shader file
//
///////////////////////////////////////////
Shader "Torappu/Particles-L2D/Ram/Disturb(CustomData)" {
Properties {

[Toggle] _HGCustomVertexStream ("Use Custom Data", Float) = 0.0

_MainColor ("MainCol", Color) = (0.5,0.5,0.5,0.5)

_Opacity ("Opacity", Float) = 1.0

[Enum(Default RGBA,0,R,1,G,2,B,3,A,4)] _MainTexChannel ("MainTex Channel", Float) = 0.0

_MainTex ("Maintex", 2D) = "white" { }

_MainUSpeed ("Main U Speed", Float) = 0.0

_MainVSpeed ("Main V Speed", Float) = 0.0

[Enum(Off, 0, On, 4)] _ZTest ("ZTest", Float) = 4.0

[Enum(Add, 1, AlphaBlend, 10)] _DstBlend ("Alpha Blend Mode", Float) = 1.0

[Enum(Off,5,On,1)] _PremultiplyAlpha ("Premultiply Alpha", Float) = 5.0

[Enum(Off, 0, Front, 1, Back, 2)] _CullMode ("Cull Mode", Float) = 0.0

[Header(Dissolve)] _BorderWidth ("Border Width", Range(0.0001, 1)) = 0.10000000149011612

[Enum(Default R,0,G,1,B,2,A,3)] _DissolvTexChannel ("DissolveTex Channel", Float) = 0.0

_DissolveTex ("DissolveTex", 2D) = "white" { }

_Amount ("Amount", Range(0, 1)) = 0.5

_DissolveUSpeed ("Dissolve U Speed", Float) = 0.0

_DissolveVSpeed ("Dissolve V Speed", Float) = 0.0

[Header(Ram)] [Enum(Default RGBA,0,R,1,G,2,B,3,A,4)] _RamTexChannel ("RamTex Channel", Float) = 0.0

_RamTex ("Ram Texture", 2D) = "white" { }

[Header(Disturb)] [Toggle] _DisturbInfluenceDissolveUV ("Disturb influence Dissolve(UV)", Float) = 0.0

_DisturbInfluenceMainUV ("Disturb influence Main(UV)", Range(0, 1)) = 1.0

[Enum(Default R,0,G,1,B,2,A,3)] _DisturbTexChannel ("DisturbTex Channel", Float) = 0.0

_DisturbTex ("Disturb Texture", 2D) = "black" { }

_IntensityU ("Disturb Intensity U", Range(0, 2)) = 0.0

_IntensityV ("Disturb intensity V", Range(0, 2)) = 0.0

_DisturbUSpeed ("Disturb U Speed", Float) = 0.0

_DisturbVSpeed ("Disturb V Speed", Float) = 0.0

}
SubShader {
 Tags { "IGNOREPROJECTOR" = "true" "QUEUE" = "Transparent" "RenderType" = "Transparent" }
 Pass {
  Tags { "IGNOREPROJECTOR" = "true" "QUEUE" = "Transparent" "RenderType" = "Transparent" }
 ZTest Off
 ZWrite Off
 Cull Off
  GpuProgramID 29185
}
}
}