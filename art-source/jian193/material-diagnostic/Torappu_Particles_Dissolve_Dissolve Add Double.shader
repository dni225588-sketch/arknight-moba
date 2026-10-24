//////////////////////////////////////////
//
// NOTE: This is *not* a valid shader file
//
///////////////////////////////////////////
Shader "Torappu/Particles/Dissolve/Dissolve Add Double" {
Properties {

_TintColor ("Tint Color", Color) = (0.5,0.5,0.5,0.5)

_MainTex ("MainTex", 2D) = "white" { }

_DissolveTex_01 ("DissolveTex", 2D) = "white" { }

_DissolveTex_02 ("DissolveTex", 2D) = "white" { }

_Amount_01 ("Amount_01", Range(0, 1)) = 0.5

_BorderWidth_01 ("Border Width_01", Range(0.0001, 1)) = 0.10000000149011612

_Amount_02 ("Amount_02", Range(0, 1)) = 0.5

_BorderWidth_02 ("Border Width_02", Range(0.0001, 1)) = 0.10000000149011612

[Enum(Off, 0, On, 4)] _ZTest ("ZTest", Float) = 4.0

}
SubShader {
 Tags { "IGNOREPROJECTOR" = "true" "QUEUE" = "Transparent" "RenderType" = "Transparent" }
 Pass {
  Tags { "IGNOREPROJECTOR" = "true" "QUEUE" = "Transparent" "RenderType" = "Transparent" }
 ZTest Off
 ZWrite Off
 Cull Off
  GpuProgramID 30130
}
}
}