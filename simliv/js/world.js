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
  Wink: { eyeBlinkLeft: 1, mouthSmileLeft: 0.45, mouthSmileRight: 0.45, cheekSquintLeft: 0.4 }
};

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
    g.fillStyle = "#c9955a";
    g.fillRect(0, 0, s, s);
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 4; x++) {
        const ox = ((y % 2) * s) / 8;
        g.fillStyle = y % 2 ? "#d7a86a" : "#c0894c";
        g.fillRect(x * (s / 4) + ox * 0.15, y * (s / 8), s / 4 - 2, s / 8 - 2);
        g.strokeStyle = "rgba(90,50,20,0.18)";
        g.strokeRect(x * (s / 4) + ox * 0.15, y * (s / 8), s / 4 - 2, s / 8 - 2);
      }
    }
  }, 512);
}

function tileTexture() {
  return makeCanvasTexture((g, s) => {
    g.fillStyle = "#d7e6ea";
    g.fillRect(0, 0, s, s);
    g.strokeStyle = "#b7cdd3";
    g.lineWidth = 3;
    const n = 8;
    for (let i = 0; i <= n; i++) {
      g.beginPath(); g.moveTo((i * s) / n, 0); g.lineTo((i * s) / n, s); g.stroke();
      g.beginPath(); g.moveTo(0, (i * s) / n); g.lineTo(s, (i * s) / n); g.stroke();
    }
  });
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

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x9fd0ea);
    this.scene.fog = new THREE.Fog(0x9fd0ea, 28, 55);

    this.camera = new THREE.PerspectiveCamera(42, 1, 0.08, 80);
    this.camera.position.set(12.2, 8.4, 13.6);

    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.target.set(6, 0.9, 5.2);
    this.controls.minDistance = 1.4;
    this.controls.maxDistance = 28;
    this.controls.maxPolarAngle = Math.PI * 0.48;
    this.controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };

    this.hemi = new THREE.HemisphereLight(0xfff1dc, 0x6d8a62, 0.85);
    this.scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight(0xfff3d6, 1.55);
    this.sun.position.set(8, 16, 10);
    this.sun.castShadow = true;
    const shadowSize = (window.innerWidth || 800) <= 768 ? 1024 : 2048;
    this.sun.shadow.mapSize.set(shadowSize, shadowSize);
    this.sun.shadow.camera.left = -16;
    this.sun.shadow.camera.right = 16;
    this.sun.shadow.camera.top = 16;
    this.sun.shadow.camera.bottom = -16;
    this.sun.shadow.bias = -0.00025;
    this.scene.add(this.sun);
    this.fill = new THREE.DirectionalLight(0xdde8ff, 0.28);
    this.fill.position.set(-8, 6, -4);
    this.scene.add(this.fill);
    this.lamps = [];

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
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(42, 42), new THREE.MeshStandardMaterial({ map: grass, roughness: 0.95 }));
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(6, -0.02, 6);
    ground.receiveShadow = true;
    this.scene.add(ground);

    const wood = parquetTexture();
    wood.repeat.set(6, 5);
    const tile = tileTexture();
    tile.repeat.set(4, 4);

    const addFloor = (x, z, w, d, map, color) => {
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map, color, roughness: 0.7 }));
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(x + w / 2, 0.01, z + d / 2);
      mesh.receiveShadow = true;
      this.scene.add(mesh);
    };
    addFloor(0, 0, 5, 4.5, wood, 0xffffff);
    addFloor(5, 0, 7, 4.5, wood, 0xf3e2c4);
    addFloor(0, 4.5, 3.5, 4.5, tile, 0xffffff);
    addFloor(3.5, 4.5, 4, 4.5, wood, 0xf0d8e0);
    addFloor(7.5, 4.5, 4.5, 4.5, wood, 0xe8e0cc);

    const wallMat = mat(0xf4efe6, { roughness: 0.88 });
    const addWall = (x, y, z, w, h, d) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
      m.position.set(x, y, z);
      m.castShadow = true;
      m.receiveShadow = true;
      const outward = new THREE.Vector3(x - 6, 0, z - 4.6);
      if (outward.lengthSq() < 0.01) outward.set(0, 0, 1);
      m.userData.outward = outward.normalize();
      this.walls.push(m);
      this.scene.add(m);
    };
    const H = 2.55;
    addWall(6, H / 2, -0.08, 12.2, H, 0.16);
    addWall(-0.08, H / 2, 4.5, 0.16, H, 9.2);
    addWall(12.08, H / 2, 4.5, 0.16, H, 9.2);
    addWall(1.3, H / 2, 9.08, 2.6, H, 0.16);
    addWall(7.6, H / 2, 9.08, 8.6, H, 0.16);
    addWall(5, H / 2, 2.25, 0.12, H, 4.5);
    addWall(3.5, H / 2, 6.75, 0.12, H, 4.5);
    addWall(7.5, H / 2, 6.75, 0.12, H, 4.5);
    addWall(1.75, H / 2, 4.5, 3.5, H, 0.12);
    addWall(6.3, H / 2, 4.5, 2.2, H, 0.12);
    addWall(10.2, H / 2, 4.5, 3.4, H, 0.12);

    const win = (x, y, z, w, h, rotY = 0) => {
      const frame = box(w, h, 0.06, 0xf7fbff, { roughness: 0.3, metalness: 0.1 });
      const glass = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.1, h - 0.1), new THREE.MeshStandardMaterial({
        color: 0xb9e0f5, transparent: true, opacity: 0.38, roughness: 0.05, metalness: 0.2
      }));
      frame.add(glass);
      frame.position.set(x, y, z);
      frame.rotation.y = rotY;
      this.scene.add(frame);
    };
    win(2.2, 1.5, -0.02, 1.5, 1.1);
    win(8.6, 1.5, -0.02, 1.8, 1.15);
    win(12.02, 1.5, 2.2, 1.4, 1.1, Math.PI / 2);

    const rug = (x, z, w, d, color) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat(color, { roughness: 0.95 }));
      m.rotation.x = -Math.PI / 2;
      m.position.set(x, 0.025, z);
      m.receiveShadow = true;
      this.scene.add(m);
    };
    rug(8.4, 2.3, 3.2, 2.2, 0xc45c4a);
    rug(5.5, 6.8, 2.2, 1.6, 0x6b8f71);

    this.addPlant(1.1, 10.6, 1.1);
    this.addPlant(10.8, 11.2, 1.3);
    this.addPlant(3.4, 12.4, 0.9);
    this.addTree(-1.6, 3.2);
    this.addTree(13.8, 7.4);
    this.addTree(12.6, 12.8);
    this.addPatio();
    this.addFence();

    const path = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 4.4), mat(0xcfc3ae, { roughness: 0.9 }));
    path.rotation.x = -Math.PI / 2;
    path.position.set(3.1, 0.015, 11.2);
    this.scene.add(path);
  }

  addPlant(x, z, s = 1) {
    const g = new THREE.Group();
    const pot = cyl(0.16 * s, 0.13 * s, 0.22 * s, 0xb56a3a, 12);
    pot.position.y = 0.11 * s;
    g.add(pot);
    for (let i = 0; i < 6; i++) {
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.16 * s, 10, 8), mat(0x2f8a3a));
      leaf.position.set(Math.sin(i) * 0.12 * s, 0.38 * s + (i % 2) * 0.08, Math.cos(i * 1.3) * 0.12 * s);
      leaf.scale.set(1, 1.3, 0.7);
      leaf.castShadow = true;
      g.add(leaf);
    }
    g.position.set(x, 0, z);
    this.scene.add(g);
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
      add(box(0.28, 0.32, 0.24, type === "espresso" ? 0x2a2420 : 0x3a3330), 0, 0.16, 0);
      add(cyl(0.05, 0.05, 0.08, 0xc9a227, 10), 0, 0.36, 0.02);
    } else if (type === "counter") {
      add(box(1.6, 0.9, 0.62, 0xd8c4a0), 0, 0.45, 0);
      add(box(1.64, 0.06, 0.66, 0xf2efe8), 0, 0.93, 0);
    } else if (type === "bed" || type === "betterbed") {
      add(box(1.7, 0.28, 2.05, 0x8b5a32), 0, 0.2, 0);
      add(box(1.62, 0.16, 1.95, type === "betterbed" ? 0xf3eadc : 0xe8d8c4), 0, 0.4, 0);
      add(box(1.62, 0.1, 1.3, type === "betterbed" ? 0x3d7a5a : 0x6b8f71), 0, 0.5, 0.25);
      add(box(0.5, 0.12, 0.32, 0xf7f1e6), -0.4, 0.52, -0.7);
      add(box(0.5, 0.12, 0.32, 0xf7f1e6), 0.4, 0.52, -0.7);
      add(box(1.7, 0.7, 0.1, 0x6b4428), 0, 0.55, -1.02);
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
      const c = type === "designsofa" ? 0xc45c4a : 0x4f8a68;
      add(box(1.9, 0.38, 0.82, c), 0, 0.28, 0);
      add(box(1.9, 0.42, 0.16, c), 0, 0.62, -0.33);
      add(box(0.16, 0.32, 0.82, c), -0.87, 0.5, 0);
      add(box(0.16, 0.32, 0.82, c), 0.87, 0.5, 0);
      add(box(0.5, 0.12, 0.4, 0xf0e0d0), -0.4, 0.52, 0.05);
      add(box(0.5, 0.12, 0.4, 0xf0e0d0), 0.4, 0.52, 0.05);
    } else if (type === "tv" || type === "bigtv") {
      const w = type === "bigtv" ? 1.5 : 1.05;
      add(box(w, 0.08, 0.4, 0x3a3330), 0, 0.4, 0);
      add(box(w, 0.62, 0.06, 0x15181c, { metalness: 0.4, roughness: 0.3 }), 0, 0.82, 0);
      add(box(w - 0.08, 0.54, 0.02, 0x3aa0d0, { emissive: 0x1a6088, emissiveIntensity: 0.4 }), 0, 0.82, 0.03);
    } else if (type === "bookshelf") {
      add(box(0.9, 1.8, 0.32, 0x8b5a32), 0, 0.9, 0);
      for (let i = 0; i < 4; i++) add(box(0.82, 0.04, 0.28, 0x6b4428), 0, 0.3 + i * 0.4, 0);
      const colors = [0xc45c4a, 0x3a5f9a, 0xc9a227, 0x3d7a5a, 0x6b4a8b];
      for (let i = 0; i < 10; i++) add(box(0.08, 0.28, 0.2, colors[i % colors.length]), -0.32 + (i % 5) * 0.14, 0.48 + Math.floor(i / 5) * 0.4, 0);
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
      add(cyl(0.14, 0.12, 0.2, 0xb56a3a, 12), 0, 0.1, 0);
      add(new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), mat(0x2f8a3a)), 0, 0.4, 0);
    } else if (type === "grill") {
      add(cyl(0.28, 0.3, 0.18, 0x2a2a2a, 16), 0, 0.7, 0);
      add(cyl(0.04, 0.04, 0.6, 0x333333, 8), 0, 0.3, 0);
    } else if (type === "art") {
      add(box(0.7, 0.9, 0.04, 0xd8c4b0), 0, 1.4, 0);
      add(box(0.58, 0.76, 0.02, 0xc45c4a), 0, 1.4, 0.02);
    } else if (type === "table") {
      add(box(1.5, 0.06, 0.9, 0xc4a574), 0, 0.74, 0);
      [[-0.6, -0.32], [0.6, -0.32], [-0.6, 0.32], [0.6, 0.32]].forEach(([x, z]) => add(box(0.08, 0.72, 0.08, 0x8b5a32), x, 0.36, z));
    } else if (type === "chair") {
      add(box(0.42, 0.06, 0.42, 0xc4a574), 0, 0.44, 0);
      add(box(0.42, 0.4, 0.06, 0xb08958), 0, 0.68, -0.18);
      [[-0.16, -0.16], [0.16, -0.16], [-0.16, 0.16], [0.16, 0.16]].forEach(([x, z]) => add(box(0.05, 0.42, 0.05, 0x8b5a32), x, 0.21, z));
    } else if (type === "lamp") {
      add(cyl(0.12, 0.14, 0.04, 0x3a3330, 12), 0, 0.02, 0);
      add(cyl(0.025, 0.025, 1.2, 0x6a5a48, 8), 0, 0.64, 0);
      add(cyl(0.18, 0.22, 0.22, 0xf3e2b8, 16), 0, 1.32, 0);
      const light = new THREE.PointLight(0xffd9a0, 0.0, 5, 2);
      light.position.set(0, 1.3, 0);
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
      head: root.getObjectByName("mixamorigHead"),
      bubble: null
    };
    root.position.set(opts.x, 0, opts.z);
    root.userData.personId = opts.id;
    root.traverse((o) => { o.userData.personId = opts.id; });
    this.scene.add(root);
    this.playMove(person, "Idle", 0);
    mixer.update(0);
    this.people.set(opts.id, person);
    return person;
  }

  removePerson(id) {
    const p = this.people.get(id);
    if (!p) return;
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
      p.root.rotation.y = a.rot;
      if (a.move && a.move !== p.move) this.playMove(p, a.move);
      if (a.expression) this.setExpression(p, a.expression);
      p.mixer.update(dt);
      this.updateFace(p, t, dt);
    });
    const player = actors.find((a) => a.player);
    if (player) {
      const bob = Math.sin(t * 2.2) * 0.05;
      this.plumbob.position.set(player.x, 2.12 + bob, player.z);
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
  }

  updateWalls() {
    const dist = this.camera.position.distanceTo(this.controls.target);
    const cutaway = dist < 7.5;
    const toTarget = this.controls.target.clone().sub(this.camera.position);
    const targetDir = toTarget.clone().normalize();
    this.walls.forEach((w) => {
      if (!cutaway) {
        w.visible = true;
        return;
      }
      const toWall = w.position.clone().sub(this.camera.position);
      const distWall = toWall.length();
      const facing = toWall.normalize().dot(targetDir);
      w.visible = !(facing > 0.35 && distWall < dist + 0.55);
    });
  }

  render() {
    this.controls.update();
    this.updateWalls();
    this.renderer.render(this.scene, this.camera);
  }

  fitHouse() {
    const portrait = (this.camera.aspect || 1) < 1;
    if (portrait) this.camera.position.set(13.8, 12.6, 17.4);
    else this.camera.position.set(12.2, 8.4, 13.6);
    this.camera.fov = portrait ? 54 : 42;
    this.camera.updateProjectionMatrix();
    this.controls.target.set(6, 0.85, 5.0);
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
    this.controls.target.set(x, 1.48, z);
    this.camera.position.set(spot.x, 1.78, spot.z);
    this.controls.update();
  }

  focusPair(aId, bId) {
    const a = this.people.get(aId);
    const b = this.people.get(bId);
    if (!a || !b) return this.focusPerson(aId);
    const midX = (a.root.position.x + b.root.position.x) / 2;
    const midZ = (a.root.position.z + b.root.position.z) / 2;
    const dir = b.root.position.clone().sub(a.root.position);
    if (dir.lengthSq() < 0.01) dir.set(1, 0, 0);
    dir.normalize();
    const side = new THREE.Vector3(-dir.z, 0, dir.x);
    const spot = this.cameraSpot(midX, midZ, side);
    this.controls.target.set(midX, 1.46, midZ);
    this.camera.position.set(spot.x, 1.82, spot.z);
    this.controls.update();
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
    const hits = this.raycaster.intersectObjects(objs, true);
    if (hits.length) {
      let o = hits[0].object;
      while (o && !o.userData.personId && !o.userData.objId) o = o.parent;
      if (o && o.userData.personId) return { kind: "person", id: o.userData.personId };
      if (o && o.userData.objId) return { kind: "furniture", id: o.userData.objId };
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
    const forward = new THREE.Vector3(0, 0, 1).applyQuaternion(p.root.quaternion);
    cam.position.copy(pos).add(forward.multiplyScalar(0.78)).add(new THREE.Vector3(0, 0.03, 0));
    cam.lookAt(pos.x, pos.y + 0.02, pos.z);
    renderer.render(this.scene, cam);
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
