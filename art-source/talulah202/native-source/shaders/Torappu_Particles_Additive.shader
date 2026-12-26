//////////////////////////////////////////
//
// NOTE: This is *not* a valid shader file
//
///////////////////////////////////////////
Shader "Torappu/Particles/Additive" {
Properties {

_TintColor ("Tint Color", Color) = (0.5,0.5,0.5,0.5)

[Enum(Default RGBA,0,R,1,G,2,B,3,A,4)] _MainTexChannel ("MainTex Channel", Float) = 0.0

_MainTex ("Particle Texture", 2D) = "white" { }

[Enum(Off, 0, On, 4)] _ZTest ("ZTest", Float) = 4.0

}
SubShader {
 Tags { "IGNOREPROJECTOR" = "true" "QUEUE" = "Transparent" "RenderType" = "Transparent" }
 Pass {
  Tags { "IGNOREPROJECTOR" = "true" "QUEUE" = "Transparent" "RenderType" = "Transparent" }
 ZTest Off
 ZWrite Off
 Cull Off
  GpuProgramID 6692
}
}
}