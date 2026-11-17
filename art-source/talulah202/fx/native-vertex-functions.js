// Injected inside the Talulah-only material factory. Derived from the retained
// 6f2d24fa... D3D11 vertex/fragment programs, not an alias to the older Ram shader.
function talulahVertexInstall202(s,m){
 const u=s.mat.uniforms;u.vertexNoise202={value:sample(m,'_VertexDisturbTex','black')};u.vertexWeight202={value:sample(m,'_VertexDisturbWeightTex','white')};
 if(!u.vertexNoise202.value||!u.vertexWeight202.value)throw Error('Original VertexDisturb textures are not ready');
 u.vertexNoiseST202={value:new THREE.Vector4(1,1,0,0)};u.vertexWeightST202={value:new THREE.Vector4(1,1,0,0)};u.vertexFlow202={value:new THREE.Vector2()};u.vertexIntensity202={value:new THREE.Vector3()};u.vertexNormal202={value:new THREE.Vector2()};
 const declarations='#if __VERSION__ >= 300\n#define TAL_VERTEX_SAMPLE202(s,u) textureLod(s,u,0.)\n#else\n#define TAL_VERTEX_SAMPLE202(s,u) texture2D(s,u)\n#endif\nuniform sampler2D vertexNoise202,vertexWeight202;uniform vec4 vertexNoiseST202,vertexWeightST202;uniform vec2 vertexFlow202,vertexNormal202;uniform vec3 vertexIntensity202;';
 const displacement='vec2 nativeVertexUV202=uv*vertexNoiseST202.xy+vertexNoiseST202.zw+fract(vertexFlow202*clock10);vec3 nativeVertexNoise202=TAL_VERTEX_SAMPLE202(vertexNoise202,nativeVertexUV202).rgb-.5;float nativeVertexWeight202=TAL_VERTEX_SAMPLE202(vertexWeight202,uv*vertexWeightST202.xy+vertexWeightST202.zw).r;vec3 talulahPosition202=position+nativeVertexNoise202*nativeVertexWeight202*vertexIntensity202;if(vertexNormal202.x>0.)talulahPosition202+=normalize(normal)*nativeVertexNoise202.r*nativeVertexWeight202*vertexNormal202.y;';
 if(!s.mat.vertexShader.includes('void main(){')||!s.mat.vertexShader.includes('vec4(position,1.)'))throw Error('Original VertexDisturb vertex anchor absent');
 s.mat.vertexShader=declarations+'uniform float clock10;\n'+s.mat.vertexShader.replace('void main(){','void main(){'+displacement).replaceAll('vec4(position,1.)','vec4(talulahPosition202,1.)');
}
function talulahVertexBind202(s,m,f){
 const st=k=>f[k+'_ST']||[...(m.texenv_st?.[k]?.s||[1,1]),...(m.texenv_st?.[k]?.o||[0,0])],u=s.mat.uniforms;
 u.vertexNoiseST202.value.fromArray(st('_VertexDisturbTex'));u.vertexWeightST202.value.fromArray(st('_VertexDisturbWeightTex'));u.vertexFlow202.value.set(f._VertexDisturbUSpeed||0,f._VertexDisturbVSpeed||0);u.vertexIntensity202.value.fromArray((f._VertexDisturbIntensity||[0,0,0,0]).slice(0,3));u.vertexNormal202.value.set(f._NormalDisturb||0,f._NormalDisturbIntensity||0);
 // Vertex shader texture2D has base LOD in GLSL100; GLSL300 uses explicit LOD0.
 // The source VertexDisturb fragment samples full Main/Ram RGBA and the R
 // channels of Disturb/Dissolve. It has no selectable-channel properties.
 u.channel194.value=u.auxChannel194.value=u.distChannel194.value=u.dissChannel194.value=0;
}
