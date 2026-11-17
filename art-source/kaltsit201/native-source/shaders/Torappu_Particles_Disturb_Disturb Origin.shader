//////////////////////////////////////////
//
// NOTE: This is *not* a valid shader file
//
///////////////////////////////////////////
Shader "Torappu/Particles/Disturb/Disturb Origin" {
Properties {

_MainTex ("Main Texture", 2D) = "white" { }

_DisturTex ("Disturb Texture", 2D) = "black" { }

_MainColor ("Main Color", Color) = (0.5,0.5,0.5,0.5)

_IntensityU ("Disturb Intensity U", Range(0, 2)) = 0.0

_IntensityV ("Disturb intensity V", Range(0, 2)) = 0.0

[Enum(One, 1, SrcAlpha, 5)] _SrcBlend ("SrcBlend", Float) = 1.0

[Enum(One, 1, OneMinusSrcAlpha, 10)] _DstBlend ("DstBlend", Float) = 1.0

[Enum(Off, 0, LEqual, 4)] _ZTest ("ZTest", Float) = 4.0

[Enum(UnityEngine.Rendering.CullMode)] _CullMode ("CullMode", Float) = 2.0

}
SubShader {
 Tags { "IGNOREPROJECTOR" = "true" "QUEUE" = "Transparent" "RenderType" = "Transparent" }
 Pass {
  Tags { "IGNOREPROJECTOR" = "true" "QUEUE" = "Transparent" "RenderType" = "Transparent" }
 ZTest Off
 ZWrite Off
 Cull Off
  GpuProgramID 32138
}
}
}