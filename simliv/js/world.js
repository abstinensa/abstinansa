import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { clone as cloneSkinned } from "three/addons/utils/SkeletonUtils.js";

const HOUSE = { w: 12, d: 9 };
const GARDEN_D = 5.2;
const EXPRESSIONS = {
  Neutral: {},
  Smile: { mouthSmileLeft: 0.65, mouthSmileRight: 0.65, cheekSquintLeft: 0.3, cheekSquintRight: 0.3, eyeSquintLeft: 0.15, eyeSquintRight: 0.15 },
  "Big laugh": { mouthSmileLeft: 0.9, mouthSmileRight: 0.9, jawOpen: 0.4, cheekSquintLeft: 0.55, cheekSquintRight: 0.55, eyeSquintLeft: 0.4, eyeSquintRight: 0.4, browInnerUp: 0.2 },
  Excited: { mouthSmileLeft: 0.8, mouthSmileRight: 0.8, jawOpen: 0.35, browInnerUp: 0.5, browOuterUpLeft: 0.6, browOuterUpRight: 0.6, eyeWideLeft: 0.4, eyeWideRight: 0.4 },
  Confident: { mouthSmileLeft: 0.25, mouthSmileRight: 0.25, browOuterUpRight: 0.35, eyeSquintLeft: 0.2, eyeSquintRight: 0.2 },
  Serious: { browDownLeft: 0.45, browDownRight: 0.45, mouthPressLeft: 0.4, mouthPressRight: 0.4 },
  Surprised: { browInnerUp: 0.9, browOuterUpLeft: 0.9, browOuterUpRight: 0.9, eyeWideLeft: 0.8, eyeWideRight: 0.8, jawOpen: 0.35 },
  Angry: { browDownLeft: 0.9, browDownRight: 0.9, eyeSquintLeft: 0.4, eyeSquintRight: 0.4, noseSneerLeft: 0.45, noseSneerRight: 0.45, mouthPressLeft: 0.5, mouthPressRight: 0.5 },
  Sad: { browInnerUp: 0.8, mouthFrownLeft: 0.6, mouthFrownRight: 0.6, eyeSquintLeft: 0.15, eyeSquintRight: 0.15 },
  Wink: { eyeBlinkLeft: 1, mouthSmileLeft: 0.45, mouthSmileRight: 0.45, cheekSquintLeft: 0.4 },
  Kiss: { eyeBlinkLeft: 1, eyeBlinkRight: 1, mouthSmileLeft: 0.42, mouthSmileRight: 0.42, cheekSquintLeft: 0.5, cheekSquintRight: 0.5, mouthPucker: 0.72, mouthClose: 0.35 },
  Sleep: { eyeBlinkLeft: 1, eyeBlinkRight: 1, mouthSmileLeft: 0.18, mouthSmileRight: 0.18, cheekSquintLeft: 0.12, cheekSquintRight: 0.12 }
};

function findBone(root, mixamoName) {
  if (!root) return null;
  const stripped = mixamoName.replace(":", "");
  const underscored = mixamoName.replace(/\s/g, "_").replace(/:/g, "");
  return root.getObjectByName(mixamoName) ||
    root.getObjectByName(stripped) ||
    root.getObjectByName(underscored) ||
    root.getObjectByName(mixamoName.replace("mixamorig:", "mixamorig"));
}

function mat(color, extras = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.72, metalness: 0.04, ...extras });
}

function box(w, h, d, color, extras) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, extras));
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function cyl(rt, rb, h, color, seg = 16) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat(color));
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function makeCanvasTexture(draw, size = 256) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  draw(c.getContext("2d"), size);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function parquetTexture() {
  return makeCanvasTexture((g, s) => {
    g.fillStyle = "#c9a36a";
    g.fillRect(0, 0, s, s);
    const plankW = s / 8;
    const plankH = s / 3.2;
    for (let row = -1; row < 6; row++) {
      for (let col = -1; col < 10; col++) {
        const odd = (row + col) % 2 === 0;
        g.save();
        const x = col * plankW + (odd ? 0 : plankW * 0.5);
        const y = row * (plankH * 0.55);
        g.translate(x + plankW * 0.5, y + plankH * 0.5);
        g.rotate(odd ? 0.62 : -0.62);
        const tone = 168 + ((row * 13 + col * 7) % 28);
        g.fillStyle = "rgb(" + tone + "," + (tone - 38) + "," + (tone - 78) + ")";
        g.fillRect(-plankW * 0.48, -plankH * 0.42, plankW * 0.96, plankH * 0.84);
        g.strokeStyle = "rgba(92, 58, 28, 0.22)";
        g.strokeRect(-plankW * 0.48, -plankH * 0.42, plankW * 0.96, plankH * 0.84);
        g.restore();
      }
    }
  }, 512);
}

function tileTexture() {
  return makeCanvasTexture((g, s) => {
    g.fillStyle = "#e7e1d6";
    g.fillRect(0, 0, s, s);
    for (let i = 0; i < 420; i++) {
      const r = 1 + (i % 4);
      g.fillStyle = i % 3 === 0 ? "rgba(168,156,140,0.55)" : i % 3 === 1 ? "rgba(214,196,168,0.7)" : "rgba(120,128,124,0.28)";
      g.beginPath();
      g.arc((i * 47) % s, (i * 89) % s, r, 0, Math.PI * 2);
      g.fill();
    }
    g.strokeStyle = "rgba(170,160,148,0.35)";
    g.lineWidth = 2;
    const n = 4;
    for (let i = 0; i <= n; i++) {
      g.beginPath(); g.moveTo((i * s) / n, 0); g.lineTo((i * s) / n, s); g.stroke();
      g.beginPath(); g.moveTo(0, (i * s) / n); g.lineTo(s, (i * s) / n); g.stroke();
    }
  }, 512);
}

function marbleTexture() {
  return makeCanvasTexture((g, s) => {
    g.fillStyle = "#f3eee6";
    g.fillRect(0, 0, s, s);
    g.strokeStyle = "rgba(176,168,156,0.45)";
    g.lineWidth = 2;
    for (let i = 0; i < 9; i++) {
      g.beginPath();
      g.moveTo(0, 20 + i * 26);
      g.bezierCurveTo(s * 0.3, 8 + i * 22, s * 0.6, 40 + i * 18, s, 16 + i * 24);
      g.stroke();
    }
  }, 256);
}

function rugTexture() {
  return makeCanvasTexture((g, s) => {
    g.fillStyle = "#d8c3a4";
    g.fillRect(0, 0, s, s);
    g.strokeStyle = "rgba(122, 86, 52, 0.28)";
    g.lineWidth = 3;
    for (let i = 16; i < s; i += 28) {
      g.strokeRect(i, 16, 18, s - 32);
    }
    g.fillStyle = "rgba(90, 122, 108, 0.18)";
    g.fillRect(24, 24, s - 48, s - 48);
  }, 256);
}

function grassTexture() {
  return makeCanvasTexture((g, s) => {
    g.fillStyle = "#6aaa58";
    g.fillRect(0, 0, s, s);
    for (let i = 0; i < 900; i++) {
      g.fillStyle = i % 3 ? "#5e9a4c" : "#7cbc64";
      g.fillRect(Math.random() * s, Math.random() * s, 2, 3);
    }
  }, 512);
}

export class SimWorld {
  constructor(canvas) {
    this.canvas = canvas;
    this.people = new Map();
    this.furniture = new Map();
    this.walls = [];
    this.modelCache = new Map();
    this.clock = new THREE.Clock();
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.mood = 70;
    this.minutes = 8 * 60;
    this.placeGhost = null;
    this.selectedId = null;
    this.convoShot = null;
    this.savedCam = null;
    this.camTween = null;
    this.fx = [];
    this.weddingArch = null;
    this.cribGroup = null;
    this.babyMoodSprite = null;
    this.toddlerRoot = null;
    this.forceCutaway = false;
    this.kissLean = {};
    this.kissShot = false;
    this.kissHeartsT = 0;
    this.bankGroup = null;
    this.bumps = new Map();

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x9fd0ea);
    this.scene.fog = new THREE.Fog(0x9fd0ea, 36, 78);

    this.camera = new THREE.PerspectiveCamera(42, 1, 0.08, 80);
    this.camera.position.set(12.2, 8.4, 13.6);

    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.target.set(6, 0.9, 5.2);
    this.controls.minDistance = 1.4;
    this.controls.maxDistance = 42;
    this.controls.maxPolarAngle = Math.PI * 0.48;
    this.controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };

    this.hemi = new THREE.HemisphereLight(0xfff1dc, 0x6d8a62, 0.92);
    this.scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight(0xffe2b8, 1.72);
    this.sun.position.set(8, 16, 10);
    this.sun.castShadow = true;
    const shadowSize = (window.innerWidth || 800) <= 768 ? 1024 : 2048;
    this.sun.shadow.mapSize.set(shadowSize, shadowSize);
    this.sun.shadow.camera.left = -16;
    this.sun.shadow.camera.right = 16;
    this.sun.shadow.camera.top = 16;
    this.sun.shadow.camera.bottom = -16;
    this.sun.shadow.bias = -0.00018;
    this.sun.shadow.normalBias = 0.04;
    this.scene.add(this.sun);
    this.fill = new THREE.DirectionalLight(0xdde8ff, 0.28);
    this.fill.position.set(-8, 6, -4);
    this.scene.add(this.fill);
    this.lamps = [];
    this.indoorLights = [];

    this.buildWorld();
    this.plumbob = this.makePlumbob();
    this.scene.add(this.plumbob);

    this.loader = new GLTFLoader();
    this.loader.setMeshoptDecoder(MeshoptDecoder);

    this.portraitRenderer = null;
    this.resize();
  }

  makePlumbob() {
    const geo = new THREE.OctahedronGeometry(0.16, 0);
    geo.scale(1, 1.55, 1);
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
      color: 0x3dcc6e,
      emissive: 0x1f8a48,
      emissiveIntensity: 0.55,
      transparent: true,
      opacity: 0.82,
      roughness: 0.25,
      metalness: 0.1
    }));
    m.castShadow = false;
    return m;
  }

  buildWorld() {
    const grass = grassTexture();
    grass.repeat.set(10, 10);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(78, 78), new THREE.MeshStandardMaterial({ map: grass, roughness: 0.95 }));
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(6, -0.02, 10);
    ground.receiveShadow = true;
    this.scene.add(ground);

    const wood = parquetTexture();
    wood.repeat.set(5, 4);
    const tile = tileTexture();
    tile.repeat.set(3, 3);

    const addFloor = (x, z, w, d, map, color) => {
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map, color, roughness: 0.62 }));
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(x + w / 2, 0.01, z + d / 2);
      mesh.receiveShadow = true;
      this.scene.add(mesh);
    };
    addFloor(0, 0, 5, 4.5, wood, 0xfff4e4);
    addFloor(5, 0, 7, 4.5, wood, 0xfff1dc);
    addFloor(0, 4.5, 3.5, 4.5, tile, 0xffffff);
    addFloor(3.5, 4.5, 4, 4.5, wood, 0xfff0e2);
    addFloor(7.5, 4.5, 4.5, 4.5, wood, 0xf8eedc);

    const wallMat = mat(0xefe6d8, { roughness: 0.92 });
    const H = 2.55;
    const addWall = (x, z, w, d) => {
      const g = new THREE.Group();
      const wall = new THREE.Mesh(new THREE.BoxGeometry(w, H, d), wallMat.clone());
      wall.position.y = H / 2;
      wall.castShadow = true;
      wall.receiveShadow = true;
      const base = box(w, 0.1, d + 0.018, 0xf7f4ee, { roughness: 0.5 });
      base.position.y = 0.05;
      base.castShadow = false;
      const cap = box(w, 0.06, d + 0.012, 0xf7f4ee, { roughness: 0.5 });
      cap.position.y = H + 0.03;
      cap.castShadow = false;
      g.add(wall, base, cap);
      g.position.set(x, 0, z);
      g.userData.wall = wall;
      g.userData.base = base;
      g.userData.cap = cap;
      g.userData.fullH = H;
      g.userData.windows = [];
      this.walls.push(g);
      this.scene.add(g);
      return g;
    };
    const T = 0.16;
    const north = addWall(6, -T / 2, 12 + T, T);
    addWall(-T / 2, 4.5, T, 9 + T);
    const east = addWall(12 + T / 2, 4.5, T, 9 + T);
    addWall(1.22, 9 + T / 2, 2.6, T);
    addWall(7.78, 9 + T / 2, 8.6, T);
    addWall(5, 2.25, 0.12, 4.5);
    addWall(3.5, 6.75, 0.12, 4.5);
    addWall(7.5, 6.75, 0.12, 4.5);
    addWall(1.75, 4.5, 3.5, 0.12);
    addWall(6.28, 4.5, 2.44, 0.12);
    addWall(10.2, 4.5, 3.6, 0.12);

    const win = (parent, x, y, z, w, h, rotY = 0) => {
      const frame = box(w, h, 0.07, 0xc4a574, { roughness: 0.55 });
      const glass = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.14, h - 0.14), new THREE.MeshStandardMaterial({
        color: 0xd7eef8, transparent: true, opacity: 0.28, roughness: 0.04, metalness: 0.15
      }));
      const curtainL = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.28, h + 0.18), new THREE.MeshStandardMaterial({
        color: 0xf7f1e6, transparent: true, opacity: 0.42, roughness: 0.9, side: THREE.DoubleSide
      }));
      const curtainR = curtainL.clone();
      curtainL.position.set(-w * 0.34, 0, 0.05);
      curtainR.position.set(w * 0.34, 0, 0.05);
      frame.add(glass, curtainL, curtainR);
      frame.position.set(x, y, z);
      frame.rotation.y = rotY;
      this.scene.add(frame);
      if (parent) parent.userData.windows.push(frame);
    };
    win(north, 2.2, 1.55, -T - 0.02, 1.8, 1.35);
    win(north, 8.6, 1.55, -T - 0.02, 2.15, 1.4);
    win(east, 12 + T + 0.02, 1.55, 2.2, 1.7, 1.3, Math.PI / 2);

    const rugMap = rugTexture();
    const rug = (x, z, w, d, color) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({
        map: rugMap, color, roughness: 0.95
      }));
      m.rotation.x = -Math.PI / 2;
      m.position.set(x, 0.025, z);
      m.receiveShadow = true;
      this.scene.add(m);
    };
    rug(8.4, 2.15, 3.4, 2.4, 0xf0e2cc);
    rug(5.5, 6.8, 2.4, 1.8, 0xe7d7c4);

    this.addDecor();
    this.addPlant(1.1, 10.6, 1.1);
    this.addPlant(10.8, 11.2, 1.3);
    this.addPlant(3.4, 12.4, 0.9);
    this.addTree(-1.6, 3.2);
    this.addTree(13.8, 7.4);
    this.addTree(12.6, 12.8);
    this.addPatio();
    this.addFence();
    this.addBankBranch();
    this.addNeighborhood();

    const path = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 4.4), mat(0xcfc3ae, { roughness: 0.9 }));
    path.rotation.x = -Math.PI / 2;
    path.position.set(3.1, 0.015, 11.2);
    this.scene.add(path);
    const bankPath = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 1.05), mat(0xcfc3ae, { roughness: 0.9 }));
    bankPath.rotation.x = -Math.PI / 2;
    bankPath.position.set(6.5, 0.016, 12.35);
    this.scene.add(bankPath);
  }

  addBankBranch() {
    const g = new THREE.Group();
    const add = (mesh, x, y, z) => { mesh.position.set(x, y, z); g.add(mesh); return mesh; };
    add(box(2.7, 0.08, 2.35, 0xd8cfc0), 0, 0.04, 0);
    add(box(2.7, 2.15, 0.1, 0xf3eee6), 0, 1.12, -1.12);
    add(box(0.1, 2.15, 2.35, 0xefe6d8), -1.3, 1.12, 0);
    add(box(0.1, 2.15, 2.35, 0xefe6d8), 1.3, 1.12, 0);
    add(box(2.85, 0.12, 2.5, 0xe8dfd0), 0, 2.24, 0);
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.7), new THREE.MeshStandardMaterial({
      color: 0xcfe8f2, transparent: true, opacity: 0.32, roughness: 0.06, metalness: 0.18
    }));
    add(glass, 0, 1.05, 1.16);
    add(box(0.08, 1.78, 0.08, 0xc4a574), -0.62, 1.05, 1.16);
    add(box(0.08, 1.78, 0.08, 0xc4a574), 0.62, 1.05, 1.16);
    add(box(1.32, 0.08, 0.08, 0xc4a574), 0, 1.92, 1.16);

    const signCanvas = document.createElement("canvas");
    signCanvas.width = 512;
    signCanvas.height = 128;
    const sg = signCanvas.getContext("2d");
    sg.fillStyle = "#14806c";
    sg.fillRect(0, 0, 512, 128);
    sg.fillStyle = "#ffffff";
    sg.font = "bold 64px sans-serif";
    sg.textAlign = "center";
    sg.textBaseline = "middle";
    sg.fillText("SimBanken", 256, 68);
    const signTex = new THREE.CanvasTexture(signCanvas);
    signTex.colorSpace = THREE.SRGBColorSpace;
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(1.55, 0.38),
      new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.45 })
    );
    add(sign, 0, 2.08, 1.2);

    add(box(1.55, 0.08, 0.55, 0xd8c4a0), 0, 0.92, -0.35);
    add(box(1.55, 0.82, 0.5, 0xe8dfd0), 0, 0.46, -0.35);
    add(box(0.38, 0.08, 0.38, 0x3d7a5a), -0.55, 0.46, 0.45);
    add(box(0.38, 0.08, 0.38, 0x3d7a5a), 0.55, 0.46, 0.45);
    add(box(0.38, 0.32, 0.06, 0x3d7a5a), -0.55, 0.64, 0.62);
    add(box(0.38, 0.32, 0.06, 0x3d7a5a), 0.55, 0.64, 0.62);
    const lamp = new THREE.PointLight(0xffe0b8, 0.7, 5.2, 2);
    lamp.position.set(0, 1.9, 0.1);
    g.add(lamp);
    this.indoorLights.push(lamp);

    g.position.set(10.05, 0, 12.45);
    g.rotation.y = Math.PI;
    g.userData.kind = "bank";
    g.traverse((o) => {
      o.userData.kind = "bank";
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
    this.scene.add(g);
    this.bankGroup = g;
  }

  addPlant(x, z, s = 1, cream = false) {
    const g = new THREE.Group();
    const pot = cyl(0.16 * s, 0.13 * s, 0.24 * s, cream ? 0xf0e6d6 : 0xb56a3a, 12);
    pot.position.y = 0.12 * s;
    g.add(pot);
    const stem = cyl(0.025 * s, 0.03 * s, 0.55 * s, 0x3d6b32, 8);
    stem.position.y = 0.48 * s;
    g.add(stem);
    for (let i = 0; i < 7; i++) {
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.15 * s, 8, 6), mat(i % 2 ? 0x2f7a38 : 0x3d8f42));
      leaf.position.set(Math.sin(i * 0.9) * 0.16 * s, 0.42 * s + (i % 3) * 0.12 * s, Math.cos(i * 1.2) * 0.14 * s);
      leaf.scale.set(1.15, 0.55, 1.7);
      leaf.rotation.y = i * 0.7;
      leaf.castShadow = true;
      g.add(leaf);
    }
    g.position.set(x, 0, z);
    this.scene.add(g);
    return g;
  }

  addDecor() {
    const art = (x, y, z, rotY, color) => {
      const frame = box(0.62, 0.78, 0.04, 0xf4efe6);
      const canvas = box(0.5, 0.64, 0.02, color);
      canvas.position.z = 0.02;
      frame.add(canvas);
      frame.position.set(x, y, z);
      frame.rotation.y = rotY;
      this.scene.add(frame);
    };
    art(6.55, 1.55, 0.08, 0, 0xd9c4a8);
    art(11.9, 1.55, 3.4, Math.PI / 2, 0x8aa090);

    const mirror = new THREE.Mesh(
      new THREE.CircleGeometry(0.28, 24),
      new THREE.MeshStandardMaterial({ color: 0xd8c48a, metalness: 0.72, roughness: 0.22 })
    );
    mirror.position.set(11.96, 1.55, 6.4);
    mirror.rotation.y = -Math.PI / 2;
    this.scene.add(mirror);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.3, 0.025, 8, 24),
      new THREE.MeshStandardMaterial({ color: 0xc4a056, metalness: 0.8, roughness: 0.25 })
    );
    ring.position.copy(mirror.position);
    ring.rotation.y = -Math.PI / 2;
    this.scene.add(ring);

    this.addPlant(11.35, 3.55, 1.15, true);
    this.addPlant(4.55, 1.15, 0.95, false);
    this.addPlant(6.9, 8.35, 0.85, true);

    const pendant = (x, z) => {
      const cord = cyl(0.012, 0.012, 0.55, 0x3a3330, 6);
      cord.position.set(x, 2.25, z);
      const shade = cyl(0.16, 0.2, 0.14, 0xf3e2b8, 16);
      shade.position.set(x, 1.95, z);
      const light = new THREE.PointLight(0xffd2a0, 0.55, 5.5, 2);
      light.position.set(x, 1.88, z);
      this.scene.add(cord, shade, light);
      this.indoorLights.push(light);
    };
    pendant(2.4, 1.5);
    pendant(3.4, 2.8);

    const live = new THREE.PointLight(0xffe0b8, 0.42, 8, 2);
    live.position.set(8.4, 2.1, 2.4);
    this.scene.add(live);
    this.indoorLights.push(live);
    const bedLight = new THREE.PointLight(0xffd6a8, 0.38, 6, 2);
    bedLight.position.set(5.5, 1.7, 7.1);
    this.scene.add(bedLight);
    this.indoorLights.push(bedLight);
  }

  addTree(x, z) {
    const g = new THREE.Group();
    const trunk = cyl(0.12, 0.16, 1.3, 0x7a4a28, 8);
    trunk.position.y = 0.65;
    g.add(trunk);
    const crown = new THREE.Mesh(new THREE.SphereGeometry(0.85, 12, 10), mat(0x3d8a3a));
    crown.position.y = 1.7;
    crown.castShadow = true;
    g.add(crown);
    g.position.set(x, 0, z);
    this.scene.add(g);
  }

  addPatio() {
    const deck = box(3.4, 0.08, 2.2, 0xb88955);
    deck.position.set(8.6, 0.04, 10.5);
    this.scene.add(deck);
    const table = cyl(0.42, 0.42, 0.06, 0xd8c4a0, 20);
    table.position.set(8.6, 0.62, 10.5);
    this.scene.add(table);
    const leg = cyl(0.05, 0.06, 0.55, 0x6a4a2a, 8);
    leg.position.set(8.6, 0.32, 10.5);
    this.scene.add(leg);
    [[7.8, 10.5], [9.4, 10.5], [8.6, 9.8], [8.6, 11.2]].forEach(([x, z]) => {
      const seat = box(0.42, 0.08, 0.42, 0x3d7a5a);
      seat.position.set(x, 0.42, z);
      this.scene.add(seat);
      const back = box(0.42, 0.38, 0.06, 0x3d7a5a);
      back.position.set(x, 0.64, z + (z > 10.5 ? 0.18 : z < 10.5 ? -0.18 : 0));
      this.scene.add(back);
    });
  }

  addFence() {
    for (let x = -1; x <= 13; x += 0.7) {
      const p = box(0.08, 0.7, 0.08, 0xe8dcc4);
      p.position.set(x, 0.35, 14.1);
      this.scene.add(p);
    }
  }

  addNeighborhood() {
    const asphalt = new THREE.Mesh(
      new THREE.PlaneGeometry(46, 4.4),
      new THREE.MeshStandardMaterial({ color: 0x4d545c, roughness: 0.92 })
    );
    asphalt.rotation.x = -Math.PI / 2;
    asphalt.position.set(6, 0.012, 17.3);
    asphalt.receiveShadow = true;
    this.scene.add(asphalt);

    const line = new THREE.Mesh(
      new THREE.PlaneGeometry(46, 0.12),
      new THREE.MeshStandardMaterial({ color: 0xe8d56a, roughness: 0.7 })
    );
    line.rotation.x = -Math.PI / 2;
    line.position.set(6, 0.02, 17.3);
    this.scene.add(line);

    const sidewalk = (z) => {
      const walk = new THREE.Mesh(
        new THREE.PlaneGeometry(46, 1.15),
        new THREE.MeshStandardMaterial({ color: 0xcfc6b6, roughness: 0.88 })
      );
      walk.rotation.x = -Math.PI / 2;
      walk.position.set(6, 0.018, z);
      walk.receiveShadow = true;
      this.scene.add(walk);
    };
    sidewalk(14.85);
    sidewalk(19.75);

    const curb = (z) => {
      const c = box(46, 0.1, 0.16, 0xb7b0a4);
      c.position.set(6, 0.05, z);
      this.scene.add(c);
    };
    curb(15.48);
    curb(19.12);

    const mailbox = new THREE.Group();
    const post = box(0.08, 0.9, 0.08, 0x6a4a2a);
    post.position.y = 0.45;
    const boxm = box(0.38, 0.24, 0.22, 0x3a5f9a);
    boxm.position.set(0, 0.98, 0);
    mailbox.add(post, boxm);
    mailbox.position.set(2.15, 0, 14.55);
    this.scene.add(mailbox);

    const lampPost = (x, z) => {
      const g = new THREE.Group();
      const pole = cyl(0.05, 0.07, 2.6, 0x3a4048, 8);
      pole.position.y = 1.3;
      const head = cyl(0.16, 0.12, 0.18, 0xf3e2b8, 10);
      head.position.y = 2.62;
      const light = new THREE.PointLight(0xffd9a0, 0.05, 7, 2);
      light.position.set(0, 2.5, 0);
      g.add(pole, head, light);
      g.position.set(x, 0, z);
      this.scene.add(g);
      this.lamps.push(light);
    };
    [-4, 1.2, 6.4, 11.6, 16.4].forEach((x) => {
      lampPost(x, 14.7);
      lampPost(x + 1.4, 19.9);
    });

    const hedge = (x, z, w) => {
      const h = box(w, 0.7, 0.42, 0x2f7a38);
      h.position.set(x, 0.35, z);
      this.scene.add(h);
    };
    hedge(-2.4, 14.7, 2.2);
    hedge(14.6, 14.7, 2.4);
    hedge(3.2, 20.3, 3.4);
    hedge(10.4, 20.3, 3.2);

    this.addTree(-3.4, 12.6);
    this.addTree(15.2, 12.2);
    this.addTree(-2.8, 20.6);
    this.addTree(15.6, 21.2);
    this.addTree(6.2, 24.8);

    this.addNeighborHouse(-3.6, 23.4, 0xe7d3b0, 0x8b4a3a, "Lindeveien 4");
    this.addNeighborHouse(6.1, 24.2, 0xd9e4ea, 0x3d5f7a, "Lindeveien 6");
    this.addNeighborHouse(15.4, 23.2, 0xf0d8c8, 0x6b4a3a, "Lindeveien 8");
  }

  addNeighborHouse(x, z, wall, roof, label) {
    const g = new THREE.Group();
    const body = box(4.4, 2.3, 3.4, wall);
    body.position.y = 1.15;
    const roofMesh = new THREE.Mesh(
      new THREE.ConeGeometry(3.3, 1.35, 4),
      mat(roof, { roughness: 0.7 })
    );
    roofMesh.position.y = 2.9;
    roofMesh.rotation.y = Math.PI / 4;
    const door = box(0.55, 1.15, 0.08, 0x6a4428);
    door.position.set(0, 0.58, -1.72);
    const winL = box(0.7, 0.55, 0.06, 0xb9e0f5, { roughness: 0.2, metalness: 0.15 });
    winL.position.set(-1.2, 1.35, -1.72);
    const winR = winL.clone();
    winR.position.x = 1.2;
    g.add(body, roofMesh, door, winL, winR);
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 64;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#1d3340";
    ctx.font = "bold 28px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(label, 128, 42);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    const plate = new THREE.Mesh(
      new THREE.PlaneGeometry(1.5, 0.32),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 })
    );
    plate.position.set(0, 1.85, -1.74);
    g.add(plate);
    g.position.set(x, 0, z);
    g.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
    this.scene.add(g);
  }

  furnitureMesh(type) {
    const g = new THREE.Group();
    const add = (mesh, x, y, z) => { mesh.position.set(x, y, z); g.add(mesh); return mesh; };
    if (type === "fridge") {
      add(box(0.7, 1.7, 0.65, 0xe8eef2, { metalness: 0.25, roughness: 0.35 }), 0, 0.85, 0);
      add(box(0.08, 0.28, 0.04, 0x8aa0b0), 0.28, 1.05, 0.34);
    } else if (type === "stove") {
      add(box(0.7, 0.9, 0.62, 0x3a3e44, { metalness: 0.3 }), 0, 0.45, 0);
      add(box(0.62, 0.04, 0.5, 0x1a1c20), 0, 0.92, 0);
      [[-0.16, -0.12], [0.16, -0.12], [-0.16, 0.12], [0.16, 0.12]].forEach(([x, z]) => {
        add(cyl(0.08, 0.08, 0.02, 0x222428, 12), x, 0.95, z);
      });
    } else if (type === "coffee" || type === "espresso") {
      add(box(0.3, 0.34, 0.26, type === "espresso" ? 0x2a2420 : 0x3a3330, { metalness: 0.35, roughness: 0.35 }), 0, 0.17, 0);
      add(cyl(0.045, 0.045, 0.1, 0xc4a056, 10), 0, 0.38, 0.04);
      add(box(0.12, 0.04, 0.1, 0xf4efe6), 0.08, 0.08, 0.12);
    } else if (type === "counter") {
      add(box(1.62, 0.86, 0.62, 0xe8dfd0), 0, 0.43, 0);
      for (let i = 0; i < 8; i++) add(box(0.04, 0.78, 0.02, 0xd9cbb8), -0.7 + i * 0.2, 0.42, 0.32);
      const marble = marbleTexture();
      const top = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.06, 0.68), new THREE.MeshStandardMaterial({
        map: marble, color: 0xffffff, roughness: 0.28, metalness: 0.04
      }));
      add(top, 0, 0.9, 0);
      add(cyl(0.025, 0.025, 0.22, 0x2a2a2a, 8), 0.35, 1.04, 0.08);
      add(cyl(0.018, 0.018, 0.16, 0xc4a056, 8), 0.35, 1.16, -0.02);
    } else if (type === "bed" || type === "betterbed") {
      add(box(1.78, 0.22, 2.12, 0xd9cfc0), 0, 0.16, 0);
      add(box(1.7, 0.14, 2.02, 0xf4efe6), 0, 0.34, 0);
      add(box(1.66, 0.1, 1.45, type === "betterbed" ? 0xe8dcc8 : 0xefe4d4), 0, 0.46, 0.22);
      add(box(0.52, 0.16, 0.34, 0xf7f1e6), -0.4, 0.5, -0.72);
      add(box(0.52, 0.16, 0.34, 0xf7f1e6), 0.4, 0.5, -0.72);
      add(box(1.78, 0.78, 0.12, 0xe4d8c8), 0, 0.62, -1.04);
      add(box(0.38, 0.42, 0.38, 0xe8dfd0), -1.12, 0.21, -0.7);
      add(box(0.38, 0.42, 0.38, 0xe8dfd0), 1.12, 0.21, -0.7);
      const lampL = new THREE.PointLight(0xffd6a8, 0.0, 3.4, 2);
      lampL.position.set(-1.12, 0.72, -0.7);
      const lampR = lampL.clone();
      lampR.position.x = 1.12;
      g.add(lampL, lampR);
      g.userData.lamp = lampL;
      add(cyl(0.05, 0.07, 0.16, 0xf3e2b8, 10), -1.12, 0.52, -0.7);
      add(cyl(0.05, 0.07, 0.16, 0xf3e2b8, 10), 1.12, 0.52, -0.7);
    } else if (type === "shower") {
      add(box(0.95, 0.08, 0.95, 0xd5e6ea), 0, 0.04, 0);
      const glass = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.9, 0.9), new THREE.MeshStandardMaterial({
        color: 0xcfe8f0, transparent: true, opacity: 0.22, roughness: 0.05
      }));
      add(glass, 0, 1.0, 0);
    } else if (type === "toilet") {
      add(box(0.38, 0.38, 0.5, 0xf4f7f8), 0, 0.22, 0.04);
      add(box(0.36, 0.42, 0.16, 0xeef2f4), 0, 0.5, -0.2);
    } else if (type === "sink") {
      add(box(0.55, 0.8, 0.42, 0xe8eef0), 0, 0.4, 0);
      add(cyl(0.16, 0.16, 0.06, 0xd5e2e8, 16), 0, 0.84, 0);
    } else if (type === "hottub") {
      add(cyl(0.85, 0.9, 0.55, 0x7ec8d4, 24), 0, 0.28, 0);
      add(cyl(0.7, 0.7, 0.08, 0xbfeaf0, 24), 0, 0.52, 0);
    } else if (type === "sofa" || type === "designsofa") {
      const c = type === "designsofa" ? 0xd9c4b0 : 0xe8dcc8;
      add(box(2.05, 0.34, 0.92, c, { roughness: 0.95 }), 0, 0.26, 0);
      add(box(0.92, 0.34, 0.7, c, { roughness: 0.95 }), 0.95, 0.26, 0.55);
      add(box(2.05, 0.46, 0.18, c, { roughness: 0.95 }), 0, 0.62, -0.38);
      add(box(0.18, 0.36, 0.92, c, { roughness: 0.95 }), -0.94, 0.5, 0);
      add(box(0.18, 0.36, 1.4, c, { roughness: 0.95 }), 1.28, 0.5, 0.28);
      add(box(0.42, 0.14, 0.32, 0xc47a62), -0.45, 0.5, 0.02);
      add(box(0.42, 0.14, 0.32, 0x7d9a86), 0.35, 0.5, 0.02);
      add(box(0.55, 0.08, 0.38, 0xf4efe6), 0.95, 0.48, 0.55);
      const table = cyl(0.38, 0.38, 0.05, 0xc4a574, 20);
      add(table, 0.05, 0.38, 0.95);
      add(cyl(0.05, 0.06, 0.34, 0xb08958, 10), 0.05, 0.18, 0.95);
      add(cyl(0.07, 0.06, 0.16, 0xf4efe6, 12), -0.08, 0.48, 0.95);
      add(cyl(0.035, 0.04, 0.1, 0xf7f1e6, 10), 0.16, 0.46, 0.88);
      add(box(0.22, 0.03, 0.16, 0x8aa090), 0.18, 0.43, 1.05);
    } else if (type === "tv" || type === "bigtv") {
      const w = type === "bigtv" ? 1.5 : 1.05;
      add(box(w, 0.08, 0.4, 0x3a3330), 0, 0.4, 0);
      add(box(w, 0.62, 0.06, 0x15181c, { metalness: 0.4, roughness: 0.3 }), 0, 0.82, 0);
      add(box(w - 0.08, 0.54, 0.02, 0x3aa0d0, { emissive: 0x1a6088, emissiveIntensity: 0.4 }), 0, 0.82, 0.03);
    } else if (type === "bookshelf") {
      add(box(0.95, 1.85, 0.34, 0xd8c4a0), 0, 0.92, 0);
      for (let i = 0; i < 4; i++) add(box(0.86, 0.04, 0.3, 0xc4a574), 0, 0.28 + i * 0.42, 0);
      const colors = [0xc45c4a, 0x3a5f9a, 0xc9a227, 0x3d7a5a, 0x6b4a8b, 0xd4784a];
      for (let i = 0; i < 12; i++) add(box(0.07, 0.26, 0.2, colors[i % colors.length]), -0.34 + (i % 6) * 0.13, 0.46 + Math.floor(i / 6) * 0.42, 0);
      add(cyl(0.07, 0.06, 0.14, 0xf4efe6, 10), 0.28, 1.42, 0);
      add(cyl(0.05, 0.05, 0.1, 0xc4a056, 10), -0.22, 1.4, 0);
    } else if (type === "desk") {
      add(box(1.2, 0.06, 0.6, 0xc4a574), 0, 0.74, 0);
      add(box(0.08, 0.72, 0.08, 0x8b5a32), -0.5, 0.36, -0.22);
      add(box(0.08, 0.72, 0.08, 0x8b5a32), 0.5, 0.36, -0.22);
      add(box(0.08, 0.72, 0.08, 0x8b5a32), -0.5, 0.36, 0.22);
      add(box(0.08, 0.72, 0.08, 0x8b5a32), 0.5, 0.36, 0.22);
    } else if (type === "pc" || type === "gamingpc") {
      add(box(0.5, 0.34, 0.04, 0x1a1e28), 0, 1.05, -0.1);
      add(box(0.46, 0.28, 0.02, type === "gamingpc" ? 0xc45cff : 0x6ec8f0, { emissive: 0x224466, emissiveIntensity: 0.35 }), 0, 1.05, -0.07);
      add(box(0.18, 0.38, 0.4, 0x22262e), 0.38, 0.95, 0);
    } else if (type === "plant") {
      add(cyl(0.15, 0.12, 0.22, 0xb56a3a, 12), 0, 0.11, 0);
      add(cyl(0.02, 0.025, 0.5, 0x3d6b32, 8), 0, 0.46, 0);
      for (let i = 0; i < 6; i++) {
        const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), mat(i % 2 ? 0x2f7a38 : 0x3d8f42));
        leaf.scale.set(1.1, 0.5, 1.6);
        add(leaf, Math.sin(i) * 0.12, 0.42 + (i % 3) * 0.1, Math.cos(i * 1.2) * 0.1);
      }
    } else if (type === "grill") {
      add(cyl(0.28, 0.3, 0.18, 0x2a2a2a, 16), 0, 0.7, 0);
      add(cyl(0.04, 0.04, 0.6, 0x333333, 8), 0, 0.3, 0);
    } else if (type === "art") {
      add(box(0.7, 0.9, 0.04, 0xd8c4b0), 0, 1.4, 0);
      add(box(0.58, 0.76, 0.02, 0xc45c4a), 0, 1.4, 0.02);
    } else if (type === "table") {
      add(box(1.5, 0.06, 0.9, 0xd8c4a0), 0, 0.74, 0);
      [[-0.6, -0.32], [0.6, -0.32], [-0.6, 0.32], [0.6, 0.32]].forEach(([x, z]) => add(cyl(0.035, 0.04, 0.72, 0xc4a574, 8), x, 0.36, z));
    } else if (type === "chair") {
      add(cyl(0.2, 0.2, 0.05, 0xe8dcc8, 16), 0, 0.62, 0);
      add(cyl(0.035, 0.04, 0.6, 0xc4a574, 8), 0, 0.3, 0);
      add(cyl(0.16, 0.18, 0.04, 0xc4a574, 12), 0, 0.04, 0);
      add(box(0.34, 0.28, 0.04, 0xe8dcc8), 0, 0.82, -0.16);
    } else if (type === "lamp") {
      add(cyl(0.14, 0.16, 0.04, 0xc4a056, 12), 0, 0.02, 0);
      add(cyl(0.022, 0.022, 1.35, 0xc4a574, 8), 0, 0.7, 0);
      add(cyl(0.2, 0.26, 0.24, 0xf6e6c4, 16), 0, 1.42, 0);
      const light = new THREE.PointLight(0xffd9a0, 0.0, 6, 2);
      light.position.set(0, 1.38, 0);
      g.add(light);
      g.userData.lamp = light;
    } else {
      add(box(0.5, 0.5, 0.5, 0xcccccc), 0, 0.25, 0);
    }
    g.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
    return g;
  }

  setFurniture(objects) {
    for (const [id, mesh] of this.furniture) {
      this.scene.remove(mesh);
    }
    this.furniture.clear();
    this.lamps = [];
    objects.forEach((o) => {
      const mesh = this.furnitureMesh(o.type);
      mesh.position.set(o.x, 0, o.z);
      mesh.rotation.y = o.rot || 0;
      mesh.userData.objId = o.id;
      mesh.userData.kind = "furniture";
      this.scene.add(mesh);
      this.furniture.set(o.id, mesh);
      if (mesh.userData.lamp) this.lamps.push(mesh.userData.lamp);
      mesh.traverse((c) => {
        if (c.isPointLight) this.lamps.push(c);
        if (c.userData && c.userData.lamp) this.lamps.push(c.userData.lamp);
      });
    });
  }

  setGhost(type, x, z, ok) {
    if (this.placeGhost) this.scene.remove(this.placeGhost);
    this.placeGhost = null;
    if (!type) return;
    const mesh = this.furnitureMesh(type);
    mesh.position.set(x, 0, z);
    mesh.traverse((o) => {
      if (o.isMesh && o.material) {
        o.material = o.material.clone();
        o.material.transparent = true;
        o.material.opacity = 0.45;
        o.material.color = new THREE.Color(ok ? 0x3dcc6e : 0xe25b4c);
      }
    });
    this.scene.add(mesh);
    this.placeGhost = mesh;
  }

  async loadModel(modelId) {
    if (this.modelCache.has(modelId)) return this.modelCache.get(modelId);
    await MeshoptDecoder.ready;
    const url = "assets/characters/" + modelId + ".glb";
    const pending = this.loader.loadAsync(url);
    this.modelCache.set(modelId, pending);
    try {
      return await pending;
    } catch (err) {
      this.modelCache.delete(modelId);
      throw err;
    }
  }

  prepareCharacter(root, tint) {
    const morphMeshes = [];
    root.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = true;
      o.receiveShadow = true;
      o.frustumCulled = false;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      mats.forEach((m) => {
        if (!m) return;
        if (m.map) m.map.colorSpace = THREE.SRGBColorSpace;
        const label = (o.name || "") + " " + (m.name || "");
        if (/Hair|opacity/i.test(label)) {
          m.transparent = true;
          m.alphaTest = 0.35;
          m.side = THREE.DoubleSide;
          m.depthWrite = false;
        }
        if (/Outfit_original/i.test(o.name) && tint) {
          m.color = new THREE.Color(0xffffff).lerp(new THREE.Color(tint), 0.55);
        }
      });
      if (o.morphTargetDictionary) morphMeshes.push(o);
    });
    return morphMeshes;
  }

  async spawnPerson(opts) {
    const gltf = await this.loadModel(opts.model);
    const root = cloneSkinned(gltf.scene);
    const morphMeshes = this.prepareCharacter(root, opts.tint);
    const mixer = new THREE.AnimationMixer(root);
    const actions = {};
    gltf.animations.forEach((clip) => {
      actions[clip.name] = mixer.clipAction(clip);
    });
    const person = {
      id: opts.id,
      root,
      mixer,
      actions,
      morphMeshes,
      current: {},
      expression: "Neutral",
      move: "Idle",
      nextBlink: 1 + Math.random() * 2,
      head: findBone(root, "mixamorig:Head"),
      nose: findBone(root, "Bip01 MNose") || findBone(root, "Bip01_MNose"),
      bones: {
        hips: findBone(root, "mixamorig:Hips"),
        spine: findBone(root, "mixamorig:Spine"),
        spine1: findBone(root, "mixamorig:Spine1"),
        spine2: findBone(root, "mixamorig:Spine2"),
        neck: findBone(root, "mixamorig:Neck"),
        head: findBone(root, "mixamorig:Head"),
        leftArm: findBone(root, "mixamorig:LeftArm"),
        rightArm: findBone(root, "mixamorig:RightArm"),
        leftForeArm: findBone(root, "mixamorig:LeftForeArm"),
        rightForeArm: findBone(root, "mixamorig:RightForeArm")
      },
      hipsRest: null,
      bubble: null
    };
    root.position.set(opts.x, 0, opts.z);
    root.userData.personId = opts.id;
    root.traverse((o) => { o.userData.personId = opts.id; });
    this.scene.add(root);
    this.playMove(person, "Idle", 0);
    mixer.update(0);
    if (person.bones.hips) person.hipsRest = person.bones.hips.position.clone();
    this.people.set(opts.id, person);
    return person;
  }

  removePerson(id) {
    const p = this.people.get(id);
    if (!p) return;
    this.clearBump(id);
    this.scene.remove(p.root);
    this.people.delete(id);
  }

  playMove(person, name, fade = 0.35) {
    if (!person) return;
    const next = person.actions[name] || person.actions.Idle;
    if (!next) return;
    const prev = person.actions[person.move];
    person.move = person.actions[name] ? name : "Idle";
    next.reset().setEffectiveWeight(1).play();
    if (prev && prev !== next && fade > 0) next.crossFadeFrom(prev, fade, false);
    else if (prev && prev !== next) prev.stop();
  }

  setExpression(person, name) {
    if (person) person.expression = EXPRESSIONS[name] ? name : "Neutral";
  }

  aimBoneToward(bone, target, weight) {
    if (!bone || !bone.parent || weight <= 0) return;
    const bonePos = new THREE.Vector3();
    const parentQuat = new THREE.Quaternion();
    const worldQuat = new THREE.Quaternion();
    bone.getWorldPosition(bonePos);
    bone.parent.getWorldQuaternion(parentQuat);
    bone.getWorldQuaternion(worldQuat);
    const currentDir = new THREE.Vector3(0, 1, 0).applyQuaternion(worldQuat).normalize();
    const desired = target.clone().sub(bonePos);
    if (desired.lengthSq() < 0.0001) return;
    desired.normalize();
    const swing = new THREE.Quaternion().setFromUnitVectors(currentDir, desired);
    const nextWorld = swing.multiply(worldQuat);
    const nextLocal = parentQuat.clone().invert().multiply(nextWorld);
    bone.quaternion.slerp(nextLocal, Math.min(1, weight));
  }

  applyPoseOverrides(person, actor, t) {
    const bones = person.bones || {};
    const kiss = actor.kissT || 0;
    const preg = actor.pregPose || 0;
    const belly = actor.bellyFeel || 0;
    if (kiss > 0.01) {
      const tilt = (actor.kissTilt || 1) * 8 * Math.PI / 180 * kiss;
      if (bones.spine1) bones.spine1.rotateX(0.2 * kiss);
      if (bones.spine2) bones.spine2.rotateX(0.24 * kiss);
      if (bones.neck) bones.neck.rotateX(0.26 * kiss);
      if (bones.head) {
        bones.head.rotateX(0.28 * kiss);
        bones.head.rotateZ(tilt);
      }
      if (actor.embraceX != null) {
        const chest = new THREE.Vector3(actor.embraceX, 1.18, actor.embraceZ);
        this.aimBoneToward(bones.leftArm, chest, 0.9 * kiss);
        this.aimBoneToward(bones.rightArm, chest, 0.9 * kiss);
        this.aimBoneToward(bones.leftForeArm, chest, 0.75 * kiss);
        this.aimBoneToward(bones.rightForeArm, chest, 0.75 * kiss);
      }
    } else if (belly > 0.01) {
      if (bones.spine1) bones.spine1.rotateX(0.06 * belly);
      if (bones.head) bones.head.rotateX(0.08 * belly);
      if (actor.bellyReach) {
        if (bones.rightArm) {
          bones.rightArm.rotateZ(0.85 * belly);
          bones.rightArm.rotateX(0.55 * belly);
        }
        if (bones.rightForeArm) bones.rightForeArm.rotateY(-0.7 * belly);
      }
    }
    if (preg > 0.01) {
      const sway = Math.sin(t * 2.1) * 0.03 * preg;
      if (bones.spine) bones.spine.rotateX(-0.08 * preg);
      if (bones.spine1) bones.spine1.rotateX(-0.05 * preg);
      if (bones.spine2) bones.spine2.rotateZ(sway);
    }
  }

  bumpScaleFor(progress) {
    if (progress < 0.3) return 0.42 + progress * 0.5;
    if (progress < 0.675) return 0.72 + (progress - 0.3) * 0.7;
    return 1.02 + (progress - 0.675) * 0.55;
  }

  ensureBump(personId, tint) {
    if (this.bumps.has(personId)) return this.bumps.get(personId);
    const color = new THREE.Color(tint || "#c45c6a");
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.13, 18, 14),
      new THREE.MeshStandardMaterial({
        color,
        roughness: 0.62,
        metalness: 0.02
      })
    );
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.name = "babyBump";
    this.scene.add(mesh);
    this.bumps.set(personId, mesh);
    return mesh;
  }

  clearBump(personId) {
    const mesh = this.bumps.get(personId);
    if (!mesh) return;
    this.scene.remove(mesh);
    mesh.geometry.dispose();
    mesh.material.dispose();
    this.bumps.delete(personId);
  }

  updateBump(person, actor) {
    const progress = actor.pregnancy || 0;
    if (progress <= 0.02 || (actor.lieT || 0) > 0.55) {
      const existing = this.bumps.get(person.id);
      if (existing) existing.visible = false;
      return;
    }
    const bump = this.ensureBump(person.id, actor.tint);
    bump.visible = true;
    const s = this.bumpScaleFor(progress);
    bump.scale.set(0.92 * s, 0.78 * s, 1.05 * s);
    const spine = (person.bones && (person.bones.spine1 || person.bones.spine)) || person.root;
    const pos = new THREE.Vector3();
    spine.getWorldPosition(pos);
    const forward = new THREE.Vector3(0, 0, 1).applyQuaternion(person.root.quaternion);
    const lie = actor.lieT || 0;
    if (lie > 0.01) {
      forward.set(0, 1, 0);
    }
    bump.position.copy(pos).add(forward.multiplyScalar(0.11 + 0.05 * s)).add(new THREE.Vector3(0, -0.04, 0));
    bump.quaternion.copy(person.root.quaternion);
  }

  updateKissHearts(dt) {
    if (!this.kissShot) {
      this.kissHeartsT = 0;
      return;
    }
    this.kissHeartsT -= dt;
    if (this.kissHeartsT > 0) return;
    this.kissHeartsT = 0.18;
    const shot = this.convoShot;
    if (!shot) return;
    const a = this.people.get(shot.aId);
    const b = this.people.get(shot.bId);
    if (!a || !b) return;
    const x = (a.root.position.x + b.root.position.x) / 2;
    const z = (a.root.position.z + b.root.position.z) / 2;
    this.burstFx(x, 1.62, z, Math.random() > 0.45 ? "hearts" : "pinkhearts", 2);
  }

  updateFace(person, t, dt) {
    const target = { ...(EXPRESSIONS[person.expression] || {}) };
    let blink = 0;
    if (!target.eyeBlinkLeft && !target.eyeBlinkRight) {
      if (t > person.nextBlink + 0.16) person.nextBlink = t + 2.1 + Math.random() * 3.2;
      if (t > person.nextBlink) blink = Math.sin(((t - person.nextBlink) / 0.16) * Math.PI);
    }
    const k = 1 - Math.exp(-dt * 9);
    const keys = new Set([...Object.keys(person.current), ...Object.keys(target), "eyeBlinkLeft", "eyeBlinkRight"]);
    keys.forEach((u) => {
      const eased = (person.current[u] || 0) + ((target[u] || 0) - (person.current[u] || 0)) * k;
      person.current[u] = eased;
      const v = (u === "eyeBlinkLeft" || u === "eyeBlinkRight") ? Math.min(1, Math.max(eased, blink)) : eased;
      person.morphMeshes.forEach((m) => {
        const i = m.morphTargetDictionary[u];
        if (i !== undefined) m.morphTargetInfluences[i] = v;
      });
    });
  }

  syncPeople(actors, dt) {
    const t = this.clock.elapsedTime;
    actors.forEach((a) => {
      const p = this.people.get(a.id);
      if (!p) return;
      p.root.position.x = a.x;
      p.root.position.z = a.z;
      const lean = a.lean || 0;
      const lieT = a.lieT || 0;
      if (lieT > 0.01) {
        const breath = Math.sin(t * 1.7) * 0.012 * lieT;
        p.root.rotation.x = (-Math.PI / 2) * lieT;
        p.root.rotation.y = a.rot;
        p.root.position.y = 0.18 + lieT * 0.34 + breath;
      } else {
        p.root.rotation.x = lean * 0.18;
        p.root.rotation.y = a.rot;
        p.root.position.y = a.bounce ? Math.abs(Math.sin(t * 8)) * 0.05 : 0;
      }
      if (a.move && a.move !== p.move) this.playMove(p, a.move);
      if (a.expression) this.setExpression(p, a.expression);
      p.mixer.update(dt);
      if (p.bones && p.bones.hips && p.hipsRest) {
        p.bones.hips.position.x = p.hipsRest.x;
        p.bones.hips.position.z = p.hipsRest.z;
      }
      this.applyPoseOverrides(p, a, t);
      this.updateBump(p, a);
      this.updateFace(p, t, dt);
    });
    this.updateKissHearts(dt);
    const player = actors.find((a) => a.player);
    if (player) {
      const bob = Math.sin(t * 2.2) * 0.05;
      this.plumbob.position.set(player.x, (player.lieT > 0.4 ? 1.05 : 2.12) + bob, player.z);
      this.plumbob.rotation.y += dt * 1.6;
      const c = this.mood >= 70 ? 0x3dcc6e : this.mood >= 50 ? 0xe6c84a : this.mood >= 32 ? 0xe08a3a : 0xe25b4c;
      this.plumbob.material.color.setHex(c);
      this.plumbob.material.emissive.setHex(c);
    }
  }

  setTimeOfDay(minutes) {
    this.minutes = minutes;
    const h = minutes / 60;
    let sunI = 1.5, hemiI = 0.85, sky = 0x9fd0ea, sunC = 0xfff3d6, fog = 0x9fd0ea;
    let lampI = 0.05;
    if (h < 6 || h >= 21) {
      sunI = 0.12; hemiI = 0.22; sky = 0x0e1a33; sunC = 0x8aa0d8; fog = 0x0e1a33; lampI = 1.15;
    } else if (h < 8) {
      sunI = 0.9; hemiI = 0.6; sky = 0xf0c9a0; sunC = 0xffd2a0; fog = 0xf0c9a0; lampI = 0.35;
    } else if (h >= 18) {
      sunI = 0.85; hemiI = 0.5; sky = 0xf0a070; sunC = 0xffb070; fog = 0xe09068; lampI = 0.7;
    }
    this.sun.intensity = sunI;
    this.sun.color.setHex(sunC);
    this.hemi.intensity = hemiI;
    this.scene.background.setHex(sky);
    this.scene.fog.color.setHex(fog);
    const ang = ((h - 6) / 12) * Math.PI;
    this.sun.position.set(Math.cos(ang) * 14, Math.max(3, Math.sin(ang) * 16), 8);
    this.lamps.forEach((l) => { l.intensity = lampI; });
    this.indoorLights.forEach((l) => { l.intensity = 0.28 + lampI * 0.55; });
  }

  setMood(m) { this.mood = m; }

  resize() {
    const w = this.canvas.clientWidth || 1;
    const h = this.canvas.clientHeight || 1;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.fov = this.camera.aspect < 1 ? 54 : 42;
    this.camera.updateProjectionMatrix();
    this.applyViewOffset();
  }

  applyViewOffset() {
    const w = this.canvas.clientWidth || 1;
    const h = this.canvas.clientHeight || 1;
    if (this.convoShot && w <= 768) {
      const shift = Math.round(h * (this.kissShot ? 0.16 : 0.22));
      this.camera.setViewOffset(w, h, 0, shift, w, h);
    } else {
      this.camera.clearViewOffset();
    }
    this.camera.updateProjectionMatrix();
  }

  wallBlocksView(from, to, wall) {
    const dir = to.clone().sub(from);
    const len = dir.length();
    if (len < 0.05) return false;
    dir.multiplyScalar(1 / len);
    this.raycaster.set(from, dir);
    this.raycaster.far = len;
    const hits = this.raycaster.intersectObject(wall, true);
    this.raycaster.far = Infinity;
    return hits.length > 0;
  }

  updateWalls() {
    const dist = this.camera.position.distanceTo(this.controls.target);
    const cutaway = this.forceCutaway || this.convoShot || dist < 7.5;
    const toTarget = this.controls.target.clone().sub(this.camera.position);
    const targetDir = toTarget.clone().normalize();
    const heads = [];
    if (this.convoShot) {
      [this.convoShot.aId, this.convoShot.bId].forEach((id) => {
        const p = this.people.get(id);
        if (!p) return;
        const head = new THREE.Vector3();
        if (p.head) p.head.getWorldPosition(head);
        else head.copy(p.root.position).add(new THREE.Vector3(0, 1.55, 0));
        heads.push(head);
      });
    }
    const focus = this.controls.target.clone();
    focus.y = 1.35;
    this.walls.forEach((g) => {
      let cut = false;
      if (cutaway) {
        const toWall = g.position.clone().sub(this.camera.position);
        const distWall = toWall.length();
        const facing = toWall.normalize().dot(targetDir);
        cut = facing > 0.12 && distWall < dist + 0.7;
        if (this.wallBlocksView(this.camera.position, focus, g)) cut = true;
        heads.forEach((head) => {
          if (this.wallBlocksView(this.camera.position, head, g)) cut = true;
        });
      }
      this.setWallCut(g, cut);
    });
  }

  setWallCut(group, cut) {
    const wall = group.userData.wall;
    const cap = group.userData.cap;
    const fullH = group.userData.fullH || 2.55;
    group.visible = true;
    if (cut) {
      wall.scale.y = 0.35 / fullH;
      wall.position.y = 0.175;
      cap.visible = false;
    } else {
      wall.scale.y = 1;
      wall.position.y = fullH / 2;
      cap.visible = true;
    }
    (group.userData.windows || []).forEach((win) => { win.visible = !cut; });
  }

  updateFx(dt) {
    for (let i = this.fx.length - 1; i >= 0; i--) {
      const p = this.fx[i];
      p.life -= dt;
      p.mesh.position.x += p.vel.x * dt;
      p.mesh.position.y += p.vel.y * dt;
      p.mesh.position.z += p.vel.z * dt;
      p.vel.y += (p.gravity || 0) * dt;
      if (p.mesh.material && p.mesh.material.opacity != null) {
        p.mesh.material.opacity = Math.max(0, Math.min(1, p.life / p.maxLife));
      }
      if (p.spin) p.mesh.rotation.z += p.spin * dt;
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        this.fx.splice(i, 1);
      }
    }
    if (this.cribGroup) {
      const rock = Math.sin(this.clock.elapsedTime * 1.6) * 0.035;
      this.cribGroup.rotation.z = rock;
      const baby = this.cribGroup.userData.baby;
      if (baby) baby.position.y = 0.42 + Math.sin(this.clock.elapsedTime * 2.4) * 0.015;
    }
  }

  updateCameraTween(dt) {
    if (this.convoShot) this.frameConversation(false);
    if (!this.camTween) return;
    const k = 1 - Math.exp(-dt * 5.2);
    this.camera.position.lerp(this.camTween.pos, k);
    this.controls.target.lerp(this.camTween.target, k);
    if (this.camera.position.distanceTo(this.camTween.pos) < 0.04 &&
        this.controls.target.distanceTo(this.camTween.target) < 0.03) {
      this.camera.position.copy(this.camTween.pos);
      this.controls.target.copy(this.camTween.target);
      if (!this.convoShot) this.camTween = null;
    }
    this.controls.update();
  }

  render() {
    const dt = Math.min(0.05, this.clock.getDelta() || 0.016);
    this.updateCameraTween(dt);
    this.controls.update();
    this.updateWalls();
    this.updateFx(dt);
    this.renderer.render(this.scene, this.camera);
  }

  fitHouse() {
    this.endConversationShot(false);
    const portrait = (this.camera.aspect || 1) < 1;
    if (portrait) this.camera.position.set(18.8, 17.6, 31.2);
    else this.camera.position.set(17.4, 13.4, 29.6);
    this.camera.fov = portrait ? 56 : 44;
    this.camera.updateProjectionMatrix();
    this.controls.target.set(6.0, 0.8, 14.2);
    this.controls.update();
  }

  zoomBy(factor) {
    const offset = this.camera.position.clone().sub(this.controls.target);
    const next = offset.length() * factor;
    if (next < this.controls.minDistance || next > this.controls.maxDistance) return;
    offset.setLength(next);
    this.camera.position.copy(this.controls.target).add(offset);
    this.controls.update();
  }

  cameraSpot(x, z, prefer) {
    const options = [];
    const base = prefer && prefer.lengthSq() > 0.01 ? prefer.clone().normalize() : new THREE.Vector3(0.4, 0, 1).normalize();
    const angles = [0, 0.7, -0.7, 1.4, -1.4, 2.2, -2.2, Math.PI];
    angles.forEach((a) => {
      const dir = base.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), a);
      [1.7, 2.2, 2.7].forEach((dist) => {
        const cx = x + dir.x * dist;
        const cz = z + dir.z * dist;
        const inside = cx > 0.45 && cx < 11.55 && cz > 0.45 && cz < 8.55;
        const garden = cx > 0.6 && cx < 11.4 && cz >= 8.55 && cz < 13.2;
        if (inside || garden) options.push({ x: cx, z: cz, score: (inside ? 2 : 1) - Math.abs(a) });
      });
    });
    options.sort((a, b) => b.score - a.score);
    return options[0] || { x: x + 1.6, z: z + 1.8 };
  }

  focusPerson(id) {
    const p = this.people.get(id);
    if (!p) return;
    const x = p.root.position.x;
    const z = p.root.position.z;
    const forward = new THREE.Vector3(0, 0, 1).applyQuaternion(p.root.quaternion);
    const spot = this.cameraSpot(x, z, forward);
    this.controls.target.set(x, 1.35, z);
    this.camera.position.set(spot.x, 1.62, spot.z);
    this.controls.update();
  }

  pairMetrics(aId, bId) {
    const a = this.people.get(aId);
    const b = this.people.get(bId);
    if (!a || !b) return null;
    const midX = (a.root.position.x + b.root.position.x) / 2;
    const midZ = (a.root.position.z + b.root.position.z) / 2;
    const dir = b.root.position.clone().sub(a.root.position);
    dir.y = 0;
    if (dir.lengthSq() < 0.01) dir.set(1, 0, 0);
    dir.normalize();
    const side = new THREE.Vector3(-dir.z, 0, dir.x);
    return { a, b, midX, midZ, dir, side };
  }

  cameraClearScore(cx, cz, heads) {
    const from = new THREE.Vector3(cx, 1.7, cz);
    let score = 0;
    const inside = cx > 0.4 && cx < 11.6 && cz > 0.4 && cz < 13.4;
    if (inside) score += 3;
    heads.forEach((head) => {
      let blocked = false;
      this.walls.forEach((w) => {
        if (this.wallBlocksView(from, head, w)) blocked = true;
      });
      if (!blocked) score += 4;
    });
    return score;
  }

  frameConversation(snap) {
    if (!this.convoShot) return;
    const m = this.pairMetrics(this.convoShot.aId, this.convoShot.bId);
    if (!m) return;
    const heads = [m.a, m.b].map((p) => {
      const h = new THREE.Vector3();
      if (p.head) p.head.getWorldPosition(h);
      else h.copy(p.root.position).setY(1.55);
      return h;
    });
    const mobile = (this.canvas.clientWidth || window.innerWidth) <= 768;
    const kiss = !!this.kissShot;
    const dist = kiss ? (mobile ? 2.7 : 2.35) : (mobile ? 2.85 : 2.45);
    const candidates = [];
    [1, -1].forEach((sign) => {
      if (!kiss) {
        const view = m.side.clone().multiplyScalar(sign).add(m.dir.clone().multiplyScalar(0.38)).normalize();
        candidates.push({
          x: m.midX + view.x * dist,
          z: m.midZ + view.z * dist,
          score: 0
        });
      }
      candidates.push({
        x: m.midX + m.side.x * sign * dist,
        z: m.midZ + m.side.z * sign * dist,
        score: kiss ? 2 : 0
      });
    });
    candidates.forEach((c) => { c.score = this.cameraClearScore(c.x, c.z, heads); });
    candidates.sort((a, b) => b.score - a.score);
    const spot = candidates[0] || { x: m.midX + 1.8, z: m.midZ + 1.6 };
    spot.x = Math.max(0.7, Math.min(11.3, spot.x));
    spot.z = Math.max(0.7, Math.min(12.8, spot.z));
    const faceY = heads.length === 2 ? (heads[0].y + heads[1].y) / 2 : 1.52;
    const pos = new THREE.Vector3(spot.x, kiss ? faceY + 0.12 : (mobile ? 1.62 : 1.68), spot.z);
    const target = new THREE.Vector3(m.midX, kiss ? faceY - 0.04 : (mobile ? 1.38 : 1.46), m.midZ);
    this.camTween = { pos, target };
    this.forceCutaway = true;
    this.applyViewOffset();
    if (snap) {
      this.camera.position.copy(pos);
      this.controls.target.copy(target);
      this.controls.update();
    }
  }

  beginConversationShot(aId, bId) {
    if (!this.savedCam) {
      this.savedCam = {
        pos: this.camera.position.clone(),
        target: this.controls.target.clone()
      };
    }
    this.convoShot = { aId, bId };
    this.forceCutaway = true;
    this.frameConversation(false);
  }

  setKissShot(on) {
    this.kissShot = !!on;
    if (on) this.kissHeartsT = 0;
    if (this.convoShot) this.frameConversation(true);
  }

  endConversationShot(restore = true) {
    this.convoShot = null;
    this.kissShot = false;
    this.forceCutaway = false;
    this.applyViewOffset();
    this.walls.forEach((g) => this.setWallCut(g, false));
    if (restore && this.savedCam) {
      this.camTween = {
        pos: this.savedCam.pos.clone(),
        target: this.savedCam.target.clone()
      };
    } else {
      this.camTween = null;
    }
    this.savedCam = null;
  }

  focusPair(aId, bId) {
    this.beginConversationShot(aId, bId);
    this.frameConversation(true);
  }

  makeIconSprite(kind) {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d");
    if (kind === "heart" || kind === "pinkheart") {
      g.fillStyle = kind === "pinkheart" ? "#f2a0c0" : "#e23b6a";
      g.beginPath();
      g.moveTo(64, 104);
      g.bezierCurveTo(20, 74, 18, 38, 46, 34);
      g.bezierCurveTo(58, 32, 64, 44, 64, 44);
      g.bezierCurveTo(64, 44, 70, 32, 82, 34);
      g.bezierCurveTo(110, 38, 108, 74, 64, 104);
      g.fill();
    } else if (kind === "spark") {
      g.fillStyle = "#ffe08a";
      g.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
        const r = i % 2 ? 18 : 46;
        const x = 64 + Math.cos(a) * r;
        const y = 64 + Math.sin(a) * r;
        if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
      }
      g.closePath();
      g.fill();
    } else {
      g.fillStyle = "#ffffff";
      g.beginPath();
      g.arc(64, 64, 40, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "#1d3340";
      g.font = "bold 42px sans-serif";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(kind === "laugh" ? "HA" : kind === "clap" ? "♪" : "…", 64, 68);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
      map: tex, transparent: true, depthTest: false
    }));
    sprite.scale.set(this.kissShot ? 0.18 : 0.32, this.kissShot ? 0.18 : 0.32, 1);
    sprite.renderOrder = 10;
    return sprite;
  }

  burstFx(x, y, z, kind, count = 8) {
    for (let i = 0; i < count; i++) {
      const mesh = kind === "confetti"
        ? new THREE.Mesh(
          new THREE.PlaneGeometry(0.08, 0.12),
          new THREE.MeshBasicMaterial({
            color: [0xe23b6a, 0xf2c14e, 0x3dcc6e, 0x6ec8f0, 0xffffff][i % 5],
            side: THREE.DoubleSide, transparent: true
          })
        )
        : this.makeIconSprite(kind === "hearts" ? "heart" : kind === "pinkhearts" ? "pinkheart" : kind === "sparkle" ? "spark" : kind);
      mesh.position.set(x + (Math.random() - 0.5) * 0.55, y, z + (Math.random() - 0.5) * 0.55);
      this.scene.add(mesh);
      const kissHeart = kind === "hearts" || kind === "pinkhearts";
      this.fx.push({
        mesh,
        vel: {
          x: (Math.random() - 0.5) * 0.55,
          y: (kissHeart ? 0.42 : 0.7) + Math.random() * 0.55,
          z: (Math.random() - 0.5) * 0.55
        },
        gravity: kind === "confetti" ? -1.4 : -0.08,
        spin: kind === "confetti" ? (Math.random() - 0.5) * 8 : 0,
        life: kissHeart ? 2.4 + Math.random() * 0.8 : 1.4 + Math.random() * 0.8,
        maxLife: kissHeart ? 3.1 : 2.1
      });
    }
  }

  showWeddingArch(x, z) {
    this.hideWeddingArch();
    const g = new THREE.Group();
    const postL = box(0.12, 2.3, 0.12, 0xf4efe6);
    postL.position.set(-0.85, 1.15, 0);
    const postR = box(0.12, 2.3, 0.12, 0xf4efe6);
    postR.position.set(0.85, 1.15, 0);
    const top = box(1.9, 0.12, 0.12, 0xf4efe6);
    top.position.set(0, 2.28, 0);
    g.add(postL, postR, top);
    const flowerColors = [0xf2a0b8, 0xf7d6e0, 0xffffff, 0xe23b6a, 0xf2c14e];
    for (let i = 0; i < 14; i++) {
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), mat(flowerColors[i % flowerColors.length]));
      const t = i / 13;
      fl.position.set(-0.9 + t * 1.8, 2.28 + Math.sin(t * Math.PI) * 0.18, 0.08);
      g.add(fl);
    }
    g.position.set(x, 0, z);
    this.scene.add(g);
    this.weddingArch = g;
  }

  hideWeddingArch() {
    if (!this.weddingArch) return;
    this.scene.remove(this.weddingArch);
    this.weddingArch = null;
  }

  showCrib(x, z) {
    this.hideCrib();
    const g = new THREE.Group();
    const wood = 0xc4a574;
    const rail = (w, h, d, px, py, pz) => {
      const m = box(w, h, d, wood);
      m.position.set(px, py, pz);
      g.add(m);
    };
    rail(1.15, 0.08, 0.7, 0, 0.28, 0);
    rail(1.15, 0.08, 0.08, 0, 0.62, 0.31);
    rail(1.15, 0.08, 0.08, 0, 0.62, -0.31);
    rail(0.08, 0.42, 0.7, -0.54, 0.48, 0);
    rail(0.08, 0.42, 0.7, 0.54, 0.48, 0);
    [[-0.5, -0.28], [0.5, -0.28], [-0.5, 0.28], [0.5, 0.28]].forEach(([px, pz]) => {
      rail(0.07, 0.28, 0.07, px, 0.14, pz);
    });
    const mattress = box(1.02, 0.08, 0.58, 0xf7f1e6);
    mattress.position.set(0, 0.36, 0);
    g.add(mattress);
    const baby = new THREE.Group();
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), mat(0xf0d2c0));
    body.scale.set(1.3, 0.7, 0.9);
    body.position.set(0, 0.08, 0);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 10), mat(0xf3d7c4));
    head.position.set(0.16, 0.12, 0);
    const blanket = box(0.42, 0.05, 0.32, 0xf2a0b8);
    blanket.position.set(-0.04, 0.1, 0);
    baby.add(body, head, blanket);
    baby.position.set(0, 0.42, 0);
    g.add(baby);
    g.userData.baby = baby;
    g.userData.kind = "crib";
    g.position.set(x, 0, z);
    this.scene.add(g);
    this.cribGroup = g;
    this.setBabyMood(72);
  }

  setBedTucked(objId, on) {
    const mesh = this.furniture.get(objId);
    if (!mesh) return;
    if (mesh.userData.tuck) {
      mesh.remove(mesh.userData.tuck);
      mesh.userData.tuck = null;
    }
    if (!on) return;
    const tuck = box(1.42, 0.08, 1.15, 0xf3eadc, { roughness: 0.92 });
    tuck.position.set(0, 0.56, 0.18);
    mesh.add(tuck);
    mesh.userData.tuck = tuck;
  }

  spawnZzz(x, y, z) {
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 64;
    const g = c.getContext("2d");
    g.fillStyle = "#5d7380";
    g.font = "bold 36px sans-serif";
    g.fillText("Zzz", 18, 44);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
    sprite.scale.set(0.55, 0.28, 1);
    sprite.position.set(x, y, z);
    sprite.renderOrder = 12;
    this.scene.add(sprite);
    this.fx.push({
      mesh: sprite,
      vel: { x: 0.04, y: 0.28, z: 0 },
      gravity: 0,
      life: 2.2,
      maxLife: 2.2
    });
  }

  hideCrib() {
    if (this.babyMoodSprite) {
      this.scene.remove(this.babyMoodSprite);
      this.babyMoodSprite = null;
    }
    if (!this.cribGroup) return;
    this.scene.remove(this.cribGroup);
    this.cribGroup = null;
  }

  setBabyMood(v) {
    this.babyMood = v;
    if (!this.cribGroup) return;
    if (this.babyMoodSprite) this.scene.remove(this.babyMoodSprite);
    const kind = v >= 60 ? "heart" : "spark";
    const sprite = this.makeIconSprite(kind);
    sprite.scale.set(0.22, 0.22, 1);
    sprite.position.set(this.cribGroup.position.x, 1.15, this.cribGroup.position.z);
    this.scene.add(sprite);
    this.babyMoodSprite = sprite;
  }

  showToddler(x, z, tint) {
    this.hideToddler();
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.28, 6, 10), mat(tint || 0xd4784a));
    body.position.y = 0.42;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), mat(0xf3d7c4));
    head.position.y = 0.74;
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.145, 10, 8), mat(0x5a3a28));
    hair.position.set(0, 0.8, -0.02);
    hair.scale.set(1, 0.7, 1);
    g.add(body, head, hair);
    g.position.set(x, 0, z);
    g.userData.kind = "toddler";
    this.scene.add(g);
    this.toddlerRoot = g;
  }

  hideToddler() {
    if (!this.toddlerRoot) return;
    this.scene.remove(this.toddlerRoot);
    this.toddlerRoot = null;
  }

  syncToddler(actor) {
    if (!actor || !this.toddlerRoot) return;
    this.toddlerRoot.position.x = actor.x;
    this.toddlerRoot.position.z = actor.z;
    this.toddlerRoot.rotation.y = actor.rot || 0;
    const t = this.clock.elapsedTime;
    this.toddlerRoot.position.y = actor.path && actor.path.length ? Math.abs(Math.sin(t * 10)) * 0.04 : 0;
  }

  screenToGround(sx, sy) {
    const rect = this.canvas.getBoundingClientRect();
    this.pointer.x = ((sx - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((sy - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const hit = new THREE.Vector3();
    this.raycaster.ray.intersectPlane(plane, hit);
    return hit;
  }

  projectPoint(x, y, z) {
    const v = new THREE.Vector3(x, y, z);
    v.project(this.camera);
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: (v.x * 0.5 + 0.5) * rect.width + rect.left,
      y: (-v.y * 0.5 + 0.5) * rect.height + rect.top,
      visible: v.z < 1
    };
  }

  pick(sx, sy, pad) {
    const rect = this.canvas.getBoundingClientRect();
    this.pointer.x = ((sx - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((sy - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const objs = [];
    this.people.forEach((p) => objs.push(p.root));
    this.furniture.forEach((m) => objs.push(m));
    if (this.cribGroup) objs.push(this.cribGroup);
    if (this.toddlerRoot) objs.push(this.toddlerRoot);
    if (this.bankGroup) objs.push(this.bankGroup);
    const hits = this.raycaster.intersectObjects(objs, true);
    if (hits.length) {
      let o = hits[0].object;
      while (o && !o.userData.personId && !o.userData.objId && o.userData.kind !== "crib" && o.userData.kind !== "toddler" && o.userData.kind !== "bank") o = o.parent;
      if (o && o.userData.personId) return { kind: "person", id: o.userData.personId };
      if (o && o.userData.objId) return { kind: "furniture", id: o.userData.objId };
      if (o && o.userData.kind === "crib") return { kind: "crib" };
      if (o && o.userData.kind === "toddler") return { kind: "toddler" };
      if (o && o.userData.kind === "bank") return { kind: "bank" };
    }
    const slack = pad == null ? 28 : pad;
    let bestPerson = null;
    let bestPersonD = slack;
    this.people.forEach((p) => {
      const pos = p.root.position;
      const scr = this.projectPoint(pos.x, 1.15, pos.z);
      if (!scr.visible) return;
      const d = Math.hypot(scr.x - sx, scr.y - sy);
      if (d < bestPersonD) {
        bestPersonD = d;
        bestPerson = p.id;
      }
    });
    if (bestPerson) return { kind: "person", id: bestPerson };
    let bestFurn = null;
    let bestFurnD = slack * 0.85;
    this.furniture.forEach((m, id) => {
      const scr = this.projectPoint(m.position.x, 0.6, m.position.z);
      if (!scr.visible) return;
      const d = Math.hypot(scr.x - sx, scr.y - sy);
      if (d < bestFurnD) {
        bestFurnD = d;
        bestFurn = id;
      }
    });
    if (bestFurn) return { kind: "furniture", id: bestFurn };
    const g = this.screenToGround(sx, sy);
    if (g) return { kind: "ground", x: g.x, z: g.z };
    return null;
  }

  portraitRendererFor(canvas) {
    if (!this.portraitRenderers) this.portraitRenderers = new Map();
    let renderer = this.portraitRenderers.get(canvas);
    if (!renderer) {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.portraitRenderers.set(canvas, renderer);
    }
    return renderer;
  }

  renderPortrait(canvas, personId) {
    const p = this.people.get(personId);
    if (!p || !canvas) return;
    const renderer = this.portraitRendererFor(canvas);
    const w = canvas.width;
    const h = canvas.height;
    renderer.setSize(w, h, false);
    const cam = this.portraitCam || (this.portraitCam = new THREE.PerspectiveCamera(28, 1, 0.05, 8));
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
    const head = p.head;
    const pos = new THREE.Vector3();
    if (head) head.getWorldPosition(pos);
    else pos.copy(p.root.position).add(new THREE.Vector3(0, 1.55, 0));
    const face = new THREE.Vector3(0, 0, 1);
    if (p.nose && head) {
      const nose = new THREE.Vector3();
      p.nose.getWorldPosition(nose);
      face.copy(nose).sub(pos);
    } else {
      face.applyQuaternion(p.root.quaternion);
    }
    if (face.lengthSq() < 0.0001) face.set(0, 0, 1);
    face.normalize();
    cam.position.copy(pos).add(face.multiplyScalar(0.62)).add(new THREE.Vector3(0, 0.03, 0));
    cam.lookAt(pos.x, pos.y + 0.01, pos.z);
    const hidden = [];
    this.walls.forEach((w) => {
      hidden.push([w, w.visible]);
      w.visible = false;
    });
    this.furniture.forEach((m) => {
      hidden.push([m, m.visible]);
      m.visible = false;
    });
    this.people.forEach((other) => {
      if (other.id === personId) return;
      hidden.push([other.root, other.root.visible]);
      other.root.visible = false;
    });
    if (this.plumbob) {
      hidden.push([this.plumbob, this.plumbob.visible]);
      this.plumbob.visible = false;
    }
    renderer.render(this.scene, cam);
    hidden.forEach(([obj, vis]) => { obj.visible = vis; });
  }

  projectBubble(personId) {
    const p = this.people.get(personId);
    if (!p) return null;
    const v = p.root.position.clone();
    v.y = 1.95;
    v.project(this.camera);
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: (v.x * 0.5 + 0.5) * rect.width,
      y: (-v.y * 0.5 + 0.5) * rect.height,
      visible: v.z < 1
    };
  }
}

export { HOUSE, GARDEN_D };
