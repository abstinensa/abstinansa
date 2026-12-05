// Abstinensa — slow ink field. One fullscreen shader, no dependencies.
const root = document.documentElement;
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const FINE = matchMedia('(hover: hover) and (pointer: fine)').matches;

const panels = [...document.querySelectorAll('.panel')];
const ticks = [...document.querySelectorAll('.rail li')];
const io = new IntersectionObserver(entries => {
  for (const e of entries) {
    if (!e.isIntersecting) continue;
    e.target.querySelector('.reveal')?.classList.add('in');
    const i = e.target.dataset.step;
    root.dataset.step = i;
    ticks.forEach((t, k) => t.classList.toggle('on', String(k) === i));
  }
}, { threshold: 0.42 });
panels.forEach(p => io.observe(p));

const nav = document.querySelector('.nav');
const onScrollChrome = () => nav.classList.toggle('on', scrollY > 24);
addEventListener('scroll', onScrollChrome, { passive: true });
onScrollChrome();

function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl') || c.getContext('experimental-webgl'));
  } catch { return false; }
}

const VERT = `attribute vec2 a;void main(){gl_Position=vec4(a,0.0,1.0);}`;

const FRAG = `precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform float uScroll;
uniform vec2 uPointer;
uniform float uMobile;
uniform float uDim;

float hash(vec2 p){
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
float noise(vec2 p){
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}
float fbm(vec2 p){
  float v = 0.0;
  float a = 0.52;
  mat2 m = mat2(0.78, 0.62, -0.62, 0.78);
  for (int i = 0; i < 3; i++) {
    v += a * noise(p);
    p = m * p * 2.03;
    a *= 0.5;
  }
  return v;
}

void main(){
  vec2 s = gl_FragCoord.xy / uRes;
  vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;

  float drift = uTime * 0.034 + uScroll * 0.7;
  vec2 p = vec2(uv.x * 0.72, uv.y * 1.35);
  p.x += p.y * 0.18;
  p += uPointer * vec2(0.055, -0.040);
  p.y += drift;
  p.x += uScroll * 0.08;

  vec2 q = vec2(
    fbm(p + vec2(0.0, uTime * 0.018)),
    fbm(p + vec2(5.2, 1.3) + vec2(uTime * 0.014, -uTime * 0.009))
  );
  vec2 r = vec2(
    fbm(p + 2.7 * q + vec2(1.7, 9.2) + drift * 0.15),
    fbm(p + 2.7 * q + vec2(8.3, 2.8) - drift * 0.10)
  );
  float f = fbm(p + 2.6 * r);

  vec3 abyss = vec3(0.020, 0.043, 0.082);
  vec3 navy  = vec3(0.086, 0.155, 0.275);
  vec3 slate = vec3(0.20, 0.31, 0.47);
  vec3 mist  = vec3(0.80, 0.84, 0.88);

  vec3 col = mix(abyss, navy, smoothstep(0.12, 0.68, f));
  col = mix(col, slate, smoothstep(0.22, 0.78, r.x) * 0.82);
  col = mix(col, abyss, smoothstep(0.62, 0.18, q.y) * 0.55);

  float sheen = smoothstep(0.40, 0.88, f) * smoothstep(0.15, 0.72, r.y);
  float edge = abs(fract(f * 1.7 + q.x) - 0.5);
  float thread = smoothstep(0.43, 0.50, edge);
  col = mix(col, mist, sheen * 0.18 + thread * 0.035);

  float far = fbm(p * 0.42 + vec2(2.0, uScroll * 0.22 + uTime * 0.006));
  col = mix(col, vec3(0.035, 0.07, 0.125), (1.0 - far) * 0.28);

  float left = smoothstep(0.02, 0.62, s.x);
  float lower = smoothstep(0.02, 0.48, s.y);
  float calm = mix(left, lower, uMobile);
  col *= mix(0.84, 1.0, calm);
  col *= mix(1.0, 0.86, uDim);

  vec2 vg = (s - vec2(0.58, 0.46)) * vec2(1.15, 1.05);
  col *= mix(0.82, 1.0, smoothstep(1.05, 0.25, length(vg)));

  float grain = hash(gl_FragCoord.xy) - 0.5;
  col += grain * 0.012;

  gl_FragColor = vec4(col, 1.0);
}`;

if (!hasWebGL()) root.classList.add('no-webgl');
else start();

function start() {
  const canvas = document.getElementById('scene');
  const gl = canvas.getContext('webgl', {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: false
  });
  if (!gl) { root.classList.add('no-webgl'); return; }

  const compile = (type, src) => {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      console.error(gl.getShaderInfoLog(sh));
      return null;
    }
    return sh;
  };

  let fragSrc = FRAG;
  let fs = compile(gl.FRAGMENT_SHADER, fragSrc);
  if (!fs) {
    fragSrc = FRAG.replace('precision highp float;', 'precision mediump float;');
    fs = compile(gl.FRAGMENT_SHADER, fragSrc);
  }
  const vs = compile(gl.VERTEX_SHADER, VERT);
  if (!vs || !fs) { root.classList.add('no-webgl'); return; }

  const prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.bindAttribLocation(prog, 0, 'a');
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    root.classList.add('no-webgl');
    return;
  }
  gl.useProgram(prog);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const loc = {
    res: gl.getUniformLocation(prog, 'uRes'),
    time: gl.getUniformLocation(prog, 'uTime'),
    scroll: gl.getUniformLocation(prog, 'uScroll'),
    pointer: gl.getUniformLocation(prog, 'uPointer'),
    mobile: gl.getUniformLocation(prog, 'uMobile'),
    dim: gl.getUniformLocation(prog, 'uDim')
  };

  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
  if (FINE && !REDUCED) {
    addEventListener('pointermove', e => {
      pointer.x = e.clientX / innerWidth - 0.5;
      pointer.y = e.clientY / innerHeight - 0.5;
    }, { passive: true });
  }

  let mobile = innerWidth < 760;
  function resize() {
    mobile = innerWidth < 760;
    const dpr = Math.min(devicePixelRatio || 1, mobile ? 1 : 1.15);
    const w = Math.max(1, Math.floor(innerWidth * dpr));
    const h = Math.max(1, Math.floor(innerHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    gl.viewport(0, 0, canvas.width, canvas.height);
  }
  addEventListener('resize', () => { resize(); if (REDUCED) draw(0); }, { passive: true });
  resize();

  const scrollP = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    return max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
  };
  const dimFor = step => (step === '3' || step === '4' ? 0.16 : 0);

  // Begin mid-current so the first frame is already a formed fold, not a blank field.
  let time = 18;
  let last = performance.now();
  function draw(dt) {
    if (!REDUCED) time += dt;
    const k = 1 - Math.pow(0.002, Math.max(dt, 0.016));
    pointer.sx += (pointer.x - pointer.sx) * (REDUCED ? 1 : k);
    pointer.sy += (pointer.y - pointer.sy) * (REDUCED ? 1 : k);
    gl.uniform2f(loc.res, canvas.width, canvas.height);
    gl.uniform1f(loc.time, time);
    gl.uniform1f(loc.scroll, scrollP());
    gl.uniform2f(loc.pointer, pointer.sx, pointer.sy);
    gl.uniform1f(loc.mobile, mobile ? 1 : 0);
    gl.uniform1f(loc.dim, dimFor(root.dataset.step || '0'));
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  draw(0.016);
  requestAnimationFrame(() => root.classList.add('ready'));

  let running = true;
  canvas.addEventListener('webglcontextlost', e => {
    e.preventDefault();
    running = false;
    root.classList.add('no-webgl');
  });

  if (REDUCED) {
    addEventListener('scroll', () => { if (running) draw(0); }, { passive: true });
    window.__abstinensa = { ready: true, reduced: true };
    return;
  }

  const loop = now => {
    if (!running) return;
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    draw(dt);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(now => { last = now; requestAnimationFrame(loop); });
  document.addEventListener('visibilitychange', () => {
    running = !document.hidden && !root.classList.contains('no-webgl');
    if (running) {
      last = performance.now();
      requestAnimationFrame(loop);
    }
  });
  window.__abstinensa = { ready: true, reduced: false };
}
