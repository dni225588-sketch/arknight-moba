# 原版 VertexDisturb 的局部译法依据

源 shader 为 `Torappu/Particles/Ram/VertexDisturb(CustomData)`，真实对象SHA-256为 `6f2d24fa7f334a4620c85e575b4f0ab75419dedba2002344613e7d8df4e9d7a2`。它不等同旧 Ram shader；下面是依据当前 D3D11 汇编和参数表的译法分析，尚非浏览器视觉验收结果。

`-form.json` 中 `progVertex.m_CommonParameters` 将常量映射为：CB0[17]=`_VertexDisturbIntensity`，CB0[18].xy=顶点纹理UV速度，CB0[19]=`_VertexDisturbTex_ST`，CB0[20]=权重纹理ST，CB0[21].xy=`_NormalDisturb`/`_NormalDisturbIntensity`。纹理t1为扰动图，t0为权重图。`p0-1.asm` 与custom-stream变体 `p0-2.asm` 的顶点扰动前段一致。

```glsl
vec3 noise = textureLod(vertexDisturb,
    uv * disturbST.xy + disturbST.zw + fract(time * disturbSpeed), 0.0).rgb - 0.5;
float weight = textureLod(vertexWeight, uv * weightST.xy + weightST.zw, 0.0).r;
vec3 offset = noise * weight * vertexDisturbIntensity.xyz;
if (normalDisturb > 0.0) {
    offset += normalize(normal) * noise.r * weight * normalDisturbIntensity;
}
vec3 nativePosition = position + offset;
```

这只是顶点扰动段，后续仍须保留原来的UV变换、CustomData、UV旋转、时间流动和投影。`textureLod(...,0)` 在目标WebGL版本里需采用可用的等价采样实现；源权重图为空时依原 shader 默认白纹理处理。

源材质 `oxi_83` 的 `_VertexDisturbIntensity.xyz` 为0，`_NormalDisturb=1`，`_NormalDisturbIntensity≈0.03`，因此这一个材质只产生小幅法线方向扰动。不能据此把该shader全局视为静态Ram。

`p0-4.asm` 的fragment执行Ram相乘、溶解边界、颜色和透明度流程，但固定Main/Ram为RGBA、Disturb/Dissolve取R，未包含旧Ram shader的可选通道分支。若局部复用现有Ram fragment，必须显式固定这些通道，并将新shader及其proof作为独立受支持分支，保留真实原proof；不能简单用旧proof伪装通过。深度、剔除和混合状态仍以源材质的已解析state为准。
