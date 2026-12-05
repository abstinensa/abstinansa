// Abstinensa — 3D-forside. Plain three.js, ingen byggesteg.
const root = document.documentElement;
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const FINE = matchMedia('(hover: hover) and (pointer: fine)').matches;
let MOBILE = matchMedia('(max-width: 760px)').matches;

/* ---------- UI: avsløring + framdrift (verkar òg utan WebGL) ---------- */
const panels = [...document.querySelectorAll('.panel')];
const ticks = [...document.querySelectorAll('.progress li')];
panels.forEach(p => p.querySelector('.wrap')?.classList.add('reveal'));
const io = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) {
    e.target.querySelector('.reveal')?.classList.add('in');
    const i = +e.target.dataset.step;
    root.dataset.step = i;
    ticks.forEach((t, k) => t.classList.toggle('on', k === i));
  }
}), { threshold: 0.35 });
panels.forEach(p => io.observe(p));

function hasWebGL() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); }
  catch { return false; }
}
if (!hasWebGL()) root.classList.add('no-webgl');
else import('three').then(start).catch(() => root.classList.add('no-webgl'));

/* ---------- 3D ---------- */
async function start(THREE) {
  const { RoomEnvironment } = await import('./vendor/RoomEnvironment.js');
  const canvas = document.getElementById('scene');
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: !MOBILE, powerPreference: 'high-performance' });
  } catch { root.classList.add('no-webgl'); return; }
  renderer.setPixelRatio(Math.min(devicePixelRatio, MOBILE ? 1.5 : 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); root.classList.add('no-webgl'); });

  const scene = new THREE.Scene();
  const BG = new THREE.Color('#0e0d0c');
  scene.background = BG;
  scene.fog = new THREE.Fog(BG, 9, 22);

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;

  const camera = new THREE.PerspectiveCamera(38, innerWidth / innerHeight, 0.1, 60);

  /* Bakgrunnsglød — gir glaset noko å bryte lyset gjennom */
  const glowMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uBoost: { value: 0 } },
    depthWrite: false,
    vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `
      varying vec2 vUv; uniform float uTime; uniform float uBoost;
      void main(){
        vec2 p = vUv - .5;
        float r = length(p);
        float a = atan(p.y, p.x);
        float rays = .5 + .5*sin(a*7. + uTime*.15) * sin(a*3. - uTime*.1);
        vec3 amber = vec3(.91,.60,.32), copper = vec3(.55,.26,.12), ink = vec3(.055,.051,.047);
        vec3 c = mix(amber*(.95+uBoost*.6), copper*.8, smoothstep(.0,.14,r));
        c = mix(c, ink, smoothstep(.06,.34,r - rays*.025));
        c += amber * .05 * rays * (1.-smoothstep(.1,.45,r));
        gl_FragColor = vec4(c,1.);
      }`
  });
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(26, 26), glowMat);
  glow.position.z = -7;
  scene.add(glow);

  /* Laben: glas-prisme med varm kjerne, banar og nodar */
  const lab = new THREE.Group();
  scene.add(lab);

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff, metalness: 0, roughness: 0.04, transmission: 1, thickness: 1.6,
    ior: 1.5, dispersion: 1.2, attenuationColor: new THREE.Color('#f4dcbc'), attenuationDistance: 7,
    clearcoat: 0.6, clearcoatRoughness: 0.08, specularIntensity: 0.7, flatShading: true,
    iridescence: 0.15, iridescenceIOR: 1.3
  });
  glassMat.envMapIntensity = 0.3;
  const prism = new THREE.Mesh(new THREE.IcosahedronGeometry(1.0, 1), glassMat);
  lab.add(prism);

  const shell = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.06, 1),
    new THREE.MeshBasicMaterial({ color: 0xf3efe6, wireframe: true, transparent: true, opacity: 0.06 })
  );
  lab.add(shell);

  const coreMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffb36a') });
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.27, 48, 48), coreMat);
  lab.add(core);
  const coreLight = new THREE.PointLight(0xffa860, 14, 9, 1.6);
  lab.add(coreLight);

  const key = new THREE.DirectionalLight(0xfff1dd, 0.9); key.position.set(4, 5, 6); scene.add(key);
  const rim = new THREE.DirectionalLight(0xe8a65d, 2.2); rim.position.set(-6, -2, -3); scene.add(rim);

  const copper = new THREE.MeshStandardMaterial({ color: 0xc47a45, metalness: 1, roughness: 0.28 });
  const ivory = new THREE.MeshStandardMaterial({ color: 0xf3efe6, metalness: 0.1, roughness: 0.35 });
  const orbits = [
    { r: 2.0, tilt: [1.15, 0.2, 0], speed: 0.32, n: 3, size: 0.075, mat: copper },
    { r: 2.55, tilt: [0.35, 0.9, 0.3], speed: -0.2, n: 2, size: 0.11, mat: ivory },
    { r: 3.15, tilt: [1.45, -0.5, 0.6], speed: 0.13, n: 4, size: 0.055, mat: copper },
  ].map(o => {
    const g = new THREE.Group();
    g.rotation.set(...o.tilt);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(o.r, 0.0055, 8, 220),
      new THREE.MeshBasicMaterial({ color: 0xf3efe6, transparent: true, opacity: 0.22 }));
    g.add(ring);
    const nodes = [];
    for (let i = 0; i < o.n; i++) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(o.size, 32, 32), o.mat);
      m.userData.phase = (i / o.n) * Math.PI * 2 + Math.random() * 0.4;
      g.add(m); nodes.push(m);
    }
    lab.add(g);
    return { ...o, g, nodes };
  });

  /* Støv i lyset */
  const COUNT = MOBILE ? 500 : 1400;
  const pos = new Float32Array(COUNT * 3);
  for (let i = 0; i < COUNT; i++) {
    const r = 2.2 + Math.pow(Math.random(), 0.6) * 9;
    const th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1);
    pos.set([r * Math.sin(ph) * Math.cos(th), r * Math.cos(ph) * 0.6, r * Math.sin(ph) * Math.sin(th)], i * 3);
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({
    color: 0xf1d9b8, size: MOBILE ? 0.03 : 0.022, transparent: true, opacity: 0.7,
    depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true
  }));
  scene.add(dust);

  /* Kamerabane styrt av scrolling: ein nøkkel per seksjon */
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const keysDesktop = [
    { cam: V(0, 0.2, 7.2),   look: V(0, 0, 0),     lab: V(1.9, 0, 0),    glow: 0.0 },
    { cam: V(-2.4, 1.0, 5.6), look: V(0.6, 0, 0),   lab: V(2.1, -0.1, 0), glow: 0.1 },
    { cam: V(0.6, 4.6, 4.4), look: V(0, 0, 0),     lab: V(-1.6, 0, 0),   glow: 0.2 },
    { cam: V(3.6, -0.6, 8.4), look: V(-0.4, 0, 0),  lab: V(-2.6, 0.3, -2), glow: 0.0 },
    { cam: V(0, 0.1, 6.4),   look: V(0, 0.2, 0),   lab: V(0, 0.2, -3.2), glow: 0.45 },
  ];
  const keysMobile = [
    { cam: V(0, 0.4, 11.5),  look: V(0, 1.4, 0),   lab: V(0, 2.5, 0),    glow: 0.0 },
    { cam: V(-2.4, 1.4, 10.2), look: V(0, 1.6, 0),  lab: V(0, 2.6, 0),    glow: 0.1 },
    { cam: V(0.4, 6.4, 6.2), look: V(0, 1.2, 0),   lab: V(0, 2.0, 0),    glow: 0.2 },
    { cam: V(2.6, 0, 11),    look: V(0, 1.5, 0),   lab: V(0, 5.5, -4),   glow: 0.0 },
    { cam: V(0, 0.4, 10),    look: V(0, 1.6, 0),   lab: V(0, 3.4, -2),   glow: 0.45 },
  ];
  let keys = MOBILE ? keysMobile : keysDesktop;

  const ease = t => t * t * (3 - 2 * t);
  const target = { cam: V(0, 0, 0), look: V(0, 0, 0), lab: V(0, 0, 0), glow: 0 };
  function poseAt(p) {
    const n = keys.length - 1;
    const x = Math.min(Math.max(p, 0), 1) * n;
    const i = Math.min(Math.floor(x), n - 1), t = ease(x - i);
    const a = keys[i], b = keys[i + 1];
    target.cam.lerpVectors(a.cam, b.cam, t);
    target.look.lerpVectors(a.look, b.look, t);
    target.lab.lerpVectors(a.lab, b.lab, t);
    target.glow = a.glow + (b.glow - a.glow) * t;
  }
  const scrollP = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    return max > 0 ? scrollY / max : 0;
  };

  const cur = { cam: V(0, 0, 0), look: V(0, 0, 0), lab: V(0, 0, 0), glow: 0 };
  poseAt(REDUCED ? 0 : scrollP());
  cur.cam.copy(target.cam); cur.look.copy(target.look); cur.lab.copy(target.lab); cur.glow = target.glow;

  const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
  if (FINE && !REDUCED) addEventListener('pointermove', e => {
    mouse.x = e.clientX / innerWidth - 0.5; mouse.y = e.clientY / innerHeight - 0.5;
  }, { passive: true });

  function resize() {
    MOBILE = matchMedia('(max-width: 760px)').matches;
    keys = MOBILE ? keysMobile : keysDesktop;
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
  }
  addEventListener('resize', () => { resize(); if (REDUCED) draw(0); }, { passive: true });
  resize();

  const clock = new THREE.Clock();
  let t = 0;
  function draw(dt) {
    t += dt;
    const k = 1 - Math.pow(0.0025, dt);           // ramme-uavhengig demping
    if (!REDUCED) poseAt(scrollP());
    cur.cam.lerp(target.cam, REDUCED ? 1 : k);
    cur.look.lerp(target.look, REDUCED ? 1 : k);
    cur.lab.lerp(target.lab, REDUCED ? 1 : k);
    cur.glow += (target.glow - cur.glow) * (REDUCED ? 1 : k);
    mouse.sx += (mouse.x - mouse.sx) * k; mouse.sy += (mouse.y - mouse.sy) * k;

    camera.position.set(cur.cam.x + mouse.sx * 0.8, cur.cam.y - mouse.sy * 0.5, cur.cam.z);
    camera.lookAt(cur.look);
    lab.position.copy(cur.lab);
    glow.position.x = cur.lab.x * 0.6; glow.position.y = cur.lab.y * 0.6;
    glow.lookAt(camera.position);

    prism.rotation.set(t * 0.11 + 0.4, t * 0.16 + 0.6, 0);
    shell.rotation.copy(prism.rotation);
    const breathe = 1 + Math.sin(t * 1.3) * 0.06 + cur.glow * 0.25;
    core.scale.setScalar(breathe);
    coreLight.intensity = 12 + cur.glow * 18;
    glowMat.uniforms.uTime.value = t;
    glowMat.uniforms.uBoost.value = cur.glow;
    for (const o of orbits) for (const m of o.nodes) {
      const a = m.userData.phase + t * o.speed;
      m.position.set(Math.cos(a) * o.r, Math.sin(a) * o.r, 0);
    }
    dust.rotation.y = t * 0.012; dust.rotation.x = Math.sin(t * 0.05) * 0.05;
    renderer.render(scene, camera);
  }

  if (REDUCED) {
    draw(0);
    root.classList.add('ready');
    return;
  }
  // første bilete, så ein mjuk inntoning
  draw(0.016);
  requestAnimationFrame(() => root.classList.add('ready'));
  renderer.setAnimationLoop(() => draw(Math.min(clock.getDelta(), 0.05)));
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) renderer.setAnimationLoop(null);
    else { clock.getDelta(); renderer.setAnimationLoop(() => draw(Math.min(clock.getDelta(), 0.05))); }
  });
  window.__abstinensa = { ready: true };
}
