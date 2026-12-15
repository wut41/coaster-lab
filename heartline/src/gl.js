/* HEARTLINE · gl.js — a small hand-written WebGL2 renderer:
   shadow-mapped sun, procedural sky + clouds, height fog, fresnel water,
   4× MSAA into an HDR target, bloom, ACES tone mapping and lens effects. */
(function (HL) {
  'use strict';

  // ---------------------------------------------------------------- GLSL chunks
  const SKY_GLSL = `
  uniform vec3 uSunDir, uSunCol, uZenith, uHorizon, uGround;
  uniform float uNight, uTime;
  float h21(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
  float vnoise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
  float fbm2(vec2 p){ float s=0., a=.5; for(int i=0;i<5;i++){ s+=a*vnoise(p); p=p*2.03+vec2(1.7,9.2); a*=.5; } return s; }
  vec3 skyCol(vec3 d){
    float y = d.y;
    float t = pow(clamp(y,0.,1.), 0.45);
    vec3 c = mix(uHorizon, uZenith, t);
    float s = max(dot(d, uSunDir), 0.);
    c += uSunCol * (pow(s, 6.)*0.22 + pow(s, 48.)*0.5) * (1.-uNight*0.6);
    c = mix(c, uGround, smoothstep(0.0, -0.25, y));
    return c;
  }`;

  const LIGHT_GLSL = `
  uniform highp sampler2DShadow uShadow;
  uniform mat4 uLightVP;
  uniform vec3 uCamPos;
  uniform float uFog, uLampBoost;
  float shadowAt(vec3 wp, vec3 n){
    vec4 l = uLightVP * vec4(wp + n*0.25, 1.);
    vec3 p = l.xyz / l.w * 0.5 + 0.5;
    if (p.x<0.||p.x>1.||p.y<0.||p.y>1.||p.z>1.) return 1.;
    float s = 0., r = 1./2048.;
    for (int x=-1;x<=1;x++) for (int y=-1;y<=1;y++) s += texture(uShadow, vec3(p.xy+vec2(x,y)*r*1.25, p.z-0.0015));
    return s/9.;
  }
  vec3 fogApply(vec3 col, vec3 wp){
    vec3 v = wp - uCamPos; float d = length(v); vec3 dir = v/d;
    float hf = exp(-max(wp.y + 10., 0.)*0.01);
    float f = 1. - exp(-max(d - 90., 0.)*uFog*(0.35+0.65*hf));
    vec3 fc = skyCol(normalize(vec3(dir.x, max(dir.y,0.02)*0.6, dir.z)));
    float sunAmt = pow(max(dot(dir, uSunDir),0.), 8.);
    fc += uSunCol*sunAmt*0.25*(1.-uNight);
    return mix(col, fc, clamp(f,0.,1.));
  }
  vec3 shade(vec3 albedo, vec3 n, vec3 wp, float spec, float emis){
    vec3 L = uSunDir;
    float ndl = max(dot(n, L), 0.);
    float sh = ndl > 0. ? shadowAt(wp, n) : 0.;
    vec3 amb = mix(uGround*0.8, uZenith*1.0 + uHorizon*0.22, n.y*0.5+0.5);
    vec3 V = normalize(uCamPos - wp);
    vec3 H = normalize(L + V);
    float sp = pow(max(dot(n, H), 0.), 48.) * spec * sh;
    float rim = pow(1.-max(dot(n,V),0.), 3.)*0.25;
    vec3 c = albedo*(uSunCol*ndl*sh*1.25 + amb*0.75) + uSunCol*sp*1.5 + skyCol(reflect(-V,n))*rim*spec;
    c += albedo * emis * uLampBoost * 6.0;
    return fogApply(c, wp);
  }`;

  const SRC = {
    skyVS: `#version 300 es
      in vec2 aPos; out vec2 vUv;
      void main(){ vUv = aPos; gl_Position = vec4(aPos, 0.9999, 1.); }`,
    skyFS: `#version 300 es
      precision highp float; in vec2 vUv; out vec4 o;
      uniform mat4 uInvVP; uniform vec3 uCamPos;
      ${SKY_GLSL}
      void main(){
        vec4 a = uInvVP * vec4(vUv, 1., 1.); vec3 d = normalize(a.xyz/a.w - uCamPos);
        vec3 c = skyCol(d);
        float s = max(dot(d, uSunDir), 0.);
        c += uSunCol * smoothstep(0.99955, 0.99985, s) * mix(18., 4., uNight);
        // clouds on a virtual plane
        if (d.y > 0.0) {
          vec2 uv = d.xz/(d.y+0.06)*0.55 + vec2(uTime*0.004, uTime*0.0015);
          float n = fbm2(uv*1.6);
          float cov = smoothstep(0.46, 0.78, n) * smoothstep(0.0, 0.12, d.y);
          float lit = pow(max(dot(d, uSunDir),0.),3.);
          vec3 cc = mix(uHorizon*0.85 + uZenith*0.2, uSunCol*1.1 + uHorizon*0.4, 0.35 + 0.65*lit);
          cc = mix(cc, vec3(0.08,0.09,0.15), uNight*0.75);
          c = mix(c, cc, cov*0.85);
          // stars
          vec2 sp = d.xz/(d.y+0.3)*180.;
          float st = step(0.9965, h21(floor(sp))) * smoothstep(0.1, 0.4, d.y) * (1.-cov);
          c += vec3(0.9,0.95,1.)*st*uNight*1.8;
        }
        o = vec4(c, 1.);
      }`,

    litVS: `#version 300 es
      in vec3 aPos; in vec3 aNor; in vec3 aCol; in float aEmi;
      uniform mat4 uVP, uModel;
      out vec3 vW; out vec3 vN; out vec3 vC; out float vE;
      void main(){
        vec4 w = uModel * vec4(aPos, 1.);
        vW = w.xyz; vN = mat3(uModel) * aNor; vC = aCol; vE = aEmi;
        gl_Position = uVP * w;
      }`,
    litFS: `#version 300 es
      precision highp float;
      in vec3 vW; in vec3 vN; in vec3 vC; in float vE; out vec4 o;
      uniform float uSpec, uDetail;
      ${SKY_GLSL}
      ${LIGHT_GLSL}
      void main(){
        vec3 n = normalize(vN);
        vec3 alb = vC;
        if (uDetail > 0.) { // terrain micro-variation
          float m = fbm2(vW.xz*0.08)*0.6 + vnoise(vW.xz*0.9)*0.4;
          alb *= 0.82 + 0.36*m;
        }
        vec3 c = shade(alb, n, vW, uSpec, vE);
        o = vec4(c, 1.);
      }`,

    waterFS: `#version 300 es
      precision highp float;
      in vec3 vW; in vec3 vN; in vec3 vC; in float vE; out vec4 o;
      ${SKY_GLSL}
      ${LIGHT_GLSL}
      void main(){
        vec2 p = vW.xz;
        float e = 0.6;
        float h0 = fbm2(p*0.07 + uTime*0.05) + fbm2(p*0.21 - uTime*0.08)*0.5;
        float hx = fbm2((p+vec2(e,0.))*0.07 + uTime*0.05) + fbm2((p+vec2(e,0.))*0.21 - uTime*0.08)*0.5;
        float hz = fbm2((p+vec2(0.,e))*0.07 + uTime*0.05) + fbm2((p+vec2(0.,e))*0.21 - uTime*0.08)*0.5;
        vec3 n = normalize(vec3(-(hx-h0)*1.4, 1., -(hz-h0)*1.4));
        vec3 V = normalize(uCamPos - vW);
        float fr = 0.03 + 0.97*pow(1.-max(dot(n,V),0.), 5.);
        vec3 refl = skyCol(reflect(-V, n));
        vec3 deep = vec3(0.02, 0.07, 0.09);
        float sh = shadowAt(vW, vec3(0,1,0));
        vec3 H = normalize(uSunDir + V);
        float sp = pow(max(dot(n,H),0.), 220.)*sh;
        vec3 c = mix(deep*(0.4+0.6*sh), refl, fr) + uSunCol*sp*5.;
        o = vec4(fogApply(c, vW), 1.);
      }`,

    shadowVS: `#version 300 es
      in vec3 aPos; uniform mat4 uLightVP, uModel;
      void main(){ gl_Position = uLightVP * uModel * vec4(aPos,1.); }`,
    shadowFS: `#version 300 es
      precision mediump float; out vec4 o; void main(){ o = vec4(1.); }`,

    quadVS: `#version 300 es
      in vec2 aPos; out vec2 vUv;
      void main(){ vUv = aPos*0.5+0.5; gl_Position = vec4(aPos,0.,1.); }`,
    brightFS: `#version 300 es
      precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uTex; uniform vec2 uTexel;
      void main(){
        vec3 c = vec3(0.);
        for (int x=-1;x<=1;x++) for(int y=-1;y<=1;y++) c += texture(uTex, vUv+vec2(x,y)*uTexel*1.5).rgb;
        c /= 9.;
        float l = max(c.r, max(c.g, c.b));
        o = vec4(c * smoothstep(1.0, 2.6, l), 1.);
      }`,
    blurFS: `#version 300 es
      precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uTex; uniform vec2 uDir;
      void main(){
        float w[5] = float[](0.227027, 0.1945946, 0.1216216, 0.054054, 0.016216);
        vec3 c = texture(uTex, vUv).rgb*w[0];
        for (int i=1;i<5;i++){ c += texture(uTex, vUv+uDir*float(i)).rgb*w[i]; c += texture(uTex, vUv-uDir*float(i)).rgb*w[i]; }
        o = vec4(c,1.);
      }`,
    finalFS: `#version 300 es
      precision highp float; in vec2 vUv; out vec4 o;
      uniform sampler2D uTex, uBloom; uniform float uExposure, uSpeedBlur, uAberr, uTime, uVignette, uFade, uBloomAmt;
      vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14), 0., 1.); }
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
      void main(){
        vec2 uv = vUv, d = uv - 0.5;
        vec3 c;
        if (uSpeedBlur > 0.001) {
          c = vec3(0.); float tw = 0.;
          for (int i=0;i<10;i++){ float t = float(i)/9.; float w = 1.-t*0.6;
            c += texture(uTex, uv - d*t*uSpeedBlur*0.06*length(d)*2.).rgb*w; tw += w; }
          c /= tw;
        } else c = texture(uTex, uv).rgb;
        if (uAberr > 0.001) {
          c.r = mix(c.r, texture(uTex, uv + d*uAberr*0.012).r, 0.8);
          c.b = mix(c.b, texture(uTex, uv - d*uAberr*0.012).b, 0.8);
        }
        c += texture(uBloom, uv).rgb * uBloomAmt;
        c = aces(c * uExposure);
        c = pow(c, vec3(1./2.2));
        float vig = 1. - dot(d, d)*uVignette;
        c *= vig;
        c += (h(uv*vec2(1920.,1080.)+uTime) - 0.5)*0.025;
        o = vec4(c * uFade, 1.);
      }`,
  };

  // ---------------------------------------------------------------- helpers
  function compile(gl, vs, fs, name) {
    const mk = (type, src) => {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(`${name}: ${gl.getShaderInfoLog(s)}`);
      return s;
    };
    const p = gl.createProgram();
    gl.attachShader(p, mk(gl.VERTEX_SHADER, vs)); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs));
    gl.bindAttribLocation(p, 0, 'aPos'); gl.bindAttribLocation(p, 1, 'aNor'); gl.bindAttribLocation(p, 2, 'aCol'); gl.bindAttribLocation(p, 3, 'aEmi');
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(`${name}: ${gl.getProgramInfoLog(p)}`);
    const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const info = gl.getActiveUniform(p, i); u[info.name.replace(/\[0\]$/, '')] = gl.getUniformLocation(p, info.name); }
    return { p, u };
  }

  // interleaved mesh: pos3 nor3 col3 emi1
  function uploadMesh(gl, m) {
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb);
    gl.bufferData(gl.ARRAY_BUFFER, m.v, gl.STATIC_DRAW);
    const S = 40;
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, S, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, S, 12);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 3, gl.FLOAT, false, S, 24);
    gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 1, gl.FLOAT, false, S, 36);
    const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.i, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    return { vao, n: m.i.length, ranges: m.ranges, marks: m.marks, vb, ib, dispose() { gl.deleteBuffer(vb); gl.deleteBuffer(ib); gl.deleteVertexArray(vao); } };
  }

  function makeTarget(gl, w, h, fmt, filter = gl.LINEAR) {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, fmt.internal, w, h, 0, gl.RGBA, fmt.type, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    return { t, fb, w, h };
  }

  // ---------------------------------------------------------------- renderer
  function createRenderer(canvas) {
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: true });
    if (!gl) return null;
    const floatOK = !!gl.getExtension('EXT_color_buffer_float');
    gl.getExtension('OES_texture_float_linear');
    const hdr = floatOK ? { internal: gl.RGBA16F, type: gl.HALF_FLOAT, rb: gl.RGBA16F } : { internal: gl.RGBA8, type: gl.UNSIGNED_BYTE, rb: gl.RGBA8 };
    const maxSamples = gl.getParameter(gl.MAX_SAMPLES) || 0;
    const samples = Math.min(4, maxSamples);

    const P = {
      sky: compile(gl, SRC.skyVS, SRC.skyFS, 'sky'),
      lit: compile(gl, SRC.litVS, SRC.litFS, 'lit'),
      water: compile(gl, SRC.litVS, SRC.waterFS, 'water'),
      shadow: compile(gl, SRC.shadowVS, SRC.shadowFS, 'shadow'),
      bright: compile(gl, SRC.quadVS, SRC.brightFS, 'bright'),
      blur: compile(gl, SRC.quadVS, SRC.blurFS, 'blur'),
      final: compile(gl, SRC.quadVS, SRC.finalFS, 'final'),
    };

    // full-screen triangle pair
    const quad = gl.createVertexArray();
    gl.bindVertexArray(quad);
    const qb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, qb);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);

    // shadow map
    const SH = 2048;
    const shadowTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, shadowTex);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SH, SH);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const shadowFB = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, shadowFB);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shadowTex, 0);
    gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);

    let W = 0, H = 0, msFB = null, msColor = null, msDepth = null, resolve = null, half = null, blurA = null, blurB = null;
    function resize(w, h) {
      if (w === W && h === H) return;
      W = w; H = h;
      if (msFB) { gl.deleteFramebuffer(msFB); gl.deleteRenderbuffer(msColor); gl.deleteRenderbuffer(msDepth); }
      [resolve, half, blurA, blurB].forEach((t) => t && (gl.deleteTexture(t.t), gl.deleteFramebuffer(t.fb)));
      msFB = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, msFB);
      msColor = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, msColor);
      if (samples > 1) gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, hdr.rb, W, H); else gl.renderbufferStorage(gl.RENDERBUFFER, hdr.rb, W, H);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, msColor);
      msDepth = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, msDepth);
      if (samples > 1) gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, gl.DEPTH_COMPONENT24, W, H); else gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, W, H);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, msDepth);
      resolve = makeTarget(gl, W, H, hdr);
      const bw = Math.max(1, W >> 2), bh = Math.max(1, H >> 2);
      half = makeTarget(gl, bw, bh, hdr); blurA = makeTarget(gl, bw, bh, hdr); blurB = makeTarget(gl, bw, bh, hdr);
    }

    function setSky(prog, env, t) {
      const u = prog.u;
      gl.uniform3fv(u.uSunDir, env.sunDir); gl.uniform3fv(u.uSunCol, env.sunCol);
      gl.uniform3fv(u.uZenith, env.zenith); gl.uniform3fv(u.uHorizon, env.horizon); gl.uniform3fv(u.uGround, env.ground);
      gl.uniform1f(u.uNight, env.night); gl.uniform1f(u.uTime, t);
    }
    function setLight(prog, f) {
      const u = prog.u;
      gl.uniformMatrix4fv(u.uLightVP, false, f.lightVP);
      gl.uniform3fv(u.uCamPos, f.camPos);
      gl.uniform1f(u.uFog, f.env.fog); gl.uniform1f(u.uLampBoost, f.env.lamps);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, shadowTex); gl.uniform1i(u.uShadow, 0);
    }

    const I = HL.m4.ident();
    // d.ranges: optional [[firstIndex, count], …] to draw only part of a mesh
    function drawMesh(d) {
      gl.bindVertexArray(d.mesh.vao);
      if (!d.ranges) { gl.drawElements(gl.TRIANGLES, d.mesh.n, gl.UNSIGNED_INT, 0); return; }
      for (const [a, n] of d.ranges) if (n > 0) gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_INT, a * 4);
    }
    // f = { view, proj, vp, invVP, camPos, lightVP, env, t, draws:[{mesh, model, spec, detail, water, shadow:bool}], post:{...} }
    function render(f) {
      // 1 · shadow pass
      gl.bindFramebuffer(gl.FRAMEBUFFER, shadowFB);
      gl.viewport(0, 0, SH, SH);
      gl.enable(gl.DEPTH_TEST); gl.depthMask(true);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3.0);
      gl.useProgram(P.shadow.p);
      gl.uniformMatrix4fv(P.shadow.u.uLightVP, false, f.lightVP);
      gl.disable(gl.CULL_FACE);
      for (const d of f.draws) {
        if (!d.castShadow) continue;
        gl.uniformMatrix4fv(P.shadow.u.uModel, false, d.model || I);
        drawMesh(d);
      }
      gl.disable(gl.POLYGON_OFFSET_FILL);

      // 2 · main pass into MSAA HDR target
      gl.bindFramebuffer(gl.FRAMEBUFFER, msFB);
      gl.viewport(0, 0, W, H);
      gl.clearColor(0, 0, 0, 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      // sky
      gl.depthMask(false); gl.disable(gl.DEPTH_TEST);
      gl.useProgram(P.sky.p); setSky(P.sky, f.env, f.t);
      gl.uniformMatrix4fv(P.sky.u.uInvVP, false, f.invVP); gl.uniform3fv(P.sky.u.uCamPos, f.camPos);
      gl.bindVertexArray(quad); gl.drawArrays(gl.TRIANGLES, 0, 6);
      gl.depthMask(true); gl.enable(gl.DEPTH_TEST);
      // geometry
      for (const d of f.draws) {
        const prog = d.water ? P.water : P.lit;
        gl.useProgram(prog.p);
        setSky(prog, f.env, f.t); setLight(prog, f);
        gl.uniformMatrix4fv(prog.u.uVP, false, f.vp);
        gl.uniformMatrix4fv(prog.u.uModel, false, d.model || I);
        if (prog.u.uSpec) gl.uniform1f(prog.u.uSpec, d.spec || 0);
        if (prog.u.uDetail) gl.uniform1f(prog.u.uDetail, d.detail || 0);
        drawMesh(d);
      }
      gl.bindVertexArray(null);

      // 3 · resolve MSAA
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, msFB);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, resolve.fb);
      gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST);
      gl.disable(gl.DEPTH_TEST);

      // 4 · bloom
      const pass = (prog, target, tex, setU) => {
        gl.bindFramebuffer(gl.FRAMEBUFFER, target ? target.fb : null);
        gl.viewport(0, 0, target ? target.w : canvas.width, target ? target.h : canvas.height);
        gl.useProgram(prog.p);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(prog.u.uTex, 0);
        setU && setU(prog.u);
        gl.bindVertexArray(quad); gl.drawArrays(gl.TRIANGLES, 0, 6);
      };
      pass(P.bright, half, resolve.t, (u) => gl.uniform2f(u.uTexel, 1 / W, 1 / H));
      pass(P.blur, blurA, half.t, (u) => gl.uniform2f(u.uDir, 1.4 / half.w, 0));
      pass(P.blur, blurB, blurA.t, (u) => gl.uniform2f(u.uDir, 0, 1.4 / half.h));
      pass(P.blur, blurA, blurB.t, (u) => gl.uniform2f(u.uDir, 2.8 / half.w, 0));
      pass(P.blur, blurB, blurA.t, (u) => gl.uniform2f(u.uDir, 0, 2.8 / half.h));

      // 5 · final composite to screen
      const pp = f.post;
      pass(P.final, null, resolve.t, (u) => {
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, blurB.t); gl.uniform1i(u.uBloom, 1);
        gl.uniform1f(u.uExposure, pp.exposure); gl.uniform1f(u.uSpeedBlur, pp.speedBlur); gl.uniform1f(u.uAberr, pp.aberr);
        gl.uniform1f(u.uTime, f.t % 100); gl.uniform1f(u.uVignette, pp.vignette); gl.uniform1f(u.uFade, pp.fade); gl.uniform1f(u.uBloomAmt, pp.bloom);
      });
    }

    return { gl, resize, render, upload: (m) => uploadMesh(gl, m), info: { floatOK, samples } };
  }

  HL.createRenderer = createRenderer;
})(globalThis.HL = globalThis.HL || {});
