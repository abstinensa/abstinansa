/* SimLiv Familie — 3D neighborhood using the same character models as SimLiv. */
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { clone as cloneSkinned } from "three/addons/utils/SkeletonUtils.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const SCALE = 0.036;
const MODEL_ROOT = "../simliv/assets/characters/";

const WORLD_CX = 1000;
const WORLD_CZ = 780;
function mapX(x) { return (x - WORLD_CX) * SCALE; }
function mapZ(y) { return (y - WORLD_CZ) * SCALE; }
function unmapX(x) { return x / SCALE + WORLD_CX; }
function unmapY(z) { return z / SCALE + WORLD_CZ; }

function mat(color, extras = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.72, metalness: 0.04, ...extras });
}

function box(w, h, d, color, extras) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, extras));
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function cyl(rt, rb, h, color, seg = 18) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat(color));
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function canvasTex(draw, size = 256) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  draw(c.getContext("2d"), size);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function grassTex() {
  return canvasTex((g, s) => {
    g.fillStyle = "#6faf78";
    g.fillRect(0, 0, s, s);
    for (let i = 0; i < 900; i++) {
      g.fillStyle = i % 3 ? "rgba(90,150,96,0.35)" : "rgba(168,206,140,0.28)";
      g.fillRect(Math.random() * s, Math.random() * s, 2, 3);
    }
  }, 256);
}

function pathTex() {
  return canvasTex((g, s) => {
    g.fillStyle = "#cfc3b0";
    g.fillRect(0, 0, s, s);
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 8; x++) {
        const tone = 176 + ((x * 13 + y * 9) % 28);
        g.fillStyle = "rgb(" + tone + "," + (tone - 8) + "," + (tone - 22) + ")";
        g.fillRect(x * 32 + 2, y * 32 + 2, 28, 28);
        g.strokeStyle = "rgba(92, 78, 62, 0.28)";
        g.strokeRect(x * 32 + 2, y * 32 + 2, 28, 28);
      }
    }
  }, 256);
}

function skyTex() {
  const c = document.createElement("canvas");
  c.width = 8;
  c.height = 256;
  const g = c.getContext("2d");
  const grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, "#8eb7d4");
  grad.addColorStop(0.42, "#d7e6ef");
  grad.addColorStop(0.72, "#f3e2c8");
  grad.addColorStop(1, "#f7efe4");
  g.fillStyle = grad;
  g.fillRect(0, 0, 8, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.LinearFilter;
  return tex;
}

function findBone(root, name) {
  if (!root || !name) return null;
  return root.getObjectByName(name) || root.getObjectByName(String(name).replace(":", ""));
}

function woodTex() {
  return canvasTex((g, s) => {
    g.fillStyle = "#c9a36a";
    g.fillRect(0, 0, s, s);
    for (let i = 0; i < 12; i++) {
      g.fillStyle = i % 2 ? "#d7b27a" : "#c09458";
      g.fillRect(0, i * 22, s, 20);
      g.strokeStyle = "rgba(92,58,28,0.25)";
      g.strokeRect(0, i * 22, s, 20);
    }
  }, 256);
}

export function modelFor(slot, style) {
  if (slot === "arve") return "jonas";
  if (slot === "sondre") return "jonas";
  if (slot === "runar") return "henrik";
  if (slot === "nusa") return "henrik";
  if (slot === "johanne" || slot === "sissel") return "maja";
  if (slot === "gerd" || slot === "einar") return "nora";
  if (slot === "karoline") return style === "bun" ? "ingrid" : "nora";
  if (slot === "stine") return style === "long" ? "maja" : "ingrid";
  if (style === "long") return "maja";
  if (style === "bun") return "ingrid";
  if (style === "cap") return "oskar";
  return "ingrid";
}

export function lookFor(slot) {
  if (slot === "nusa") return "norge";
  return "";
}

export function scaleFor(slot) {
  if (slot === "karoline") return { x: 0.86, y: 0.78, z: 0.86 };
  if (slot === "gerd" || slot === "einar") return { x: 0.97, y: 1.0, z: 0.97 };
  if (slot === "sondre") return { x: 1.03, y: 1.05, z: 1.02 };
  if (slot === "nusa") return { x: 1.04, y: 1.05, z: 1.02 };
  if (slot === "johanne" || slot === "sissel") return { x: 0.98, y: 1.0, z: 0.98 };
  if (slot === "runar") return { x: 1.02, y: 1.04, z: 1.01 };
  return { x: 1, y: 1, z: 1 };
}

export class FamilieWorld {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.scene = new THREE.Scene();
    this.sky = skyTex();
    this.scene.background = this.sky;
    this.scene.fog = new THREE.Fog(0xe7dcc8, 42, 118);
    this.camera = new THREE.PerspectiveCamera(38, 1, 0.1, 240);
    this.camera.position.set(12, 14, 16);
    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.target.set(0, 0.8, 0);
    this.controls.minDistance = 6;
    this.controls.maxDistance = 48;
    this.controls.minPolarAngle = THREE.MathUtils.degToRad(25);
    this.controls.maxPolarAngle = THREE.MathUtils.degToRad(65);
    this.controls.enablePan = true;
    this.controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };
    this.controls.addEventListener("start", () => { this.userCam = true; });
    this.controls.addEventListener("end", () => { this.userCamUntil = performance.now() + 1800; this.userCam = false; });
    this.clock = new THREE.Clock();
    this.pickables = [];
    this.loader = new GLTFLoader();
    this.loader.setMeshoptDecoder(MeshoptDecoder);
    this.modelCache = new Map();
    this.people = new Map();
    this.hood = new THREE.Group();
    this.room = new THREE.Group();
    this.scene.add(this.hood);
    this.scene.add(this.room);
    this.room.visible = false;
    this.fountainBits = [];
    this.waterMeshes = [];
    this.plumbob = this.makePlumbob();
    this.scene.add(this.plumbob);
    this.ground = null;
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.mode = "hood";
    this.ready = false;
    this.addLights();
    this.buildNeighborhood();
    this.resize();
  }

  addLights() {
    this.scene.add(new THREE.HemisphereLight(0xfff6ea, 0x8aa888, 1.18));
    const fill = new THREE.DirectionalLight(0xe7f1f8, 0.42);
    fill.position.set(-8, 10, -6);
    this.scene.add(fill);
    const sun = new THREE.DirectionalLight(0xffe6c4, 1.85);
    sun.position.set(10, 18, 8);
    sun.castShadow = true;
    sun.shadow.radius = 3;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    const shadow = (window.innerWidth || 800) <= 768 ? 1024 : 2048;
    sun.shadow.mapSize.set(shadow, shadow);
    sun.shadow.camera.left = -42;
    sun.shadow.camera.right = 42;
    sun.shadow.camera.top = 42;
    sun.shadow.camera.bottom = -42;
    sun.shadow.bias = -0.0002;
    this.scene.add(sun);
    this.sun = sun;
  }

  makePlumbob() {
    const geo = new THREE.OctahedronGeometry(0.16, 0);
    geo.scale(1, 1.55, 1);
    return new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
      color: 0x3dcc6e,
      emissive: 0x1f8a48,
      emissiveIntensity: 0.7,
      transparent: true,
      opacity: 0.88,
      roughness: 0.22
    }));
  }

  buildNeighborhood() {
    const grassMap = grassTex();
    grassMap.repeat.set(10, 8);
    const grass = new THREE.Mesh(
      new THREE.PlaneGeometry(78, 64),
      new THREE.MeshStandardMaterial({ map: grassMap, roughness: 0.95 })
    );
    grass.rotation.x = -Math.PI / 2;
    grass.receiveShadow = true;
    this.hood.add(grass);
    this.ground = grass;
    this.addRoadLoop();
    this.addFountain(mapX(980), mapZ(920));
    this.addPlaza(980, 920);
    this.addPark();
    this.addWaterfront();
    this.addDistrictLots();

    this.hood.add(this.makeVilla(mapX(525), mapZ(155), "stine", 0x3f4a46, 0x3d7a5a));
    this.hood.add(this.makeVilla(mapX(800), mapZ(155), "gerd", 0x8d5a45, 0xc4785a));
    this.hood.add(this.makeYellowHouse(mapX(1075), mapZ(155)));
    this.hood.add(this.makeVenue(mapX(1345), mapZ(155), "byggetomt"));
    this.hood.add(this.makeCastle(mapX(555), mapZ(455)));
    this.hood.add(this.makeWoodHouse(mapX(920), mapZ(460)));
    this.hood.add(this.makeFootballHouse(mapX(1260), mapZ(440)));
    this.hood.add(this.makeHospital(mapX(185), mapZ(165)));
    this.hood.add(this.makeFireStation(mapX(195), mapZ(440)));
    this.hood.add(this.makeFireTruck(mapX(300), mapZ(575)));
    this.hood.add(this.makeVenue(mapX(715), mapZ(755), "bibliotek"));
    this.hood.add(this.makeVenue(mapX(955), mapZ(755), "kafe"));
    this.hood.add(this.makeVenue(mapX(1215), mapZ(755), "bar"));
    this.hood.add(this.makeVenue(mapX(1455), mapZ(755), "museum"));
    this.hood.add(this.makeVenue(mapX(745), mapZ(1075), "kino"));
    this.hood.add(this.makeBank(mapX(1405), mapZ(1090)));
    this.hood.add(this.makePitch(mapX(1480), mapZ(430)));
    this.hood.add(this.makePool(mapX(1500), mapZ(590)));
    this.addHobbyStations();
    this.addGreenery();
    const tripod = new THREE.Group();
    const stick = cyl(0.025, 0.03, 1.1, 0x2c333a, 8);
    stick.position.y = 0.55;
    tripod.add(stick);
    const phone = box(0.12, 0.2, 0.03, 0x111318);
    phone.position.y = 1.16;
    tripod.add(phone);
    tripod.position.set(mapX(1088), 0, mapZ(980));
    this.markPick(tripod, { type: "filmvideo", id: "tripod" });
    this.addHitPad(tripod, 0.5, 1.3, 0.5);
    this.hood.add(tripod);
    this.addCars();
    this.sheep = [];
    [[1435, 600], [1470, 612], [1405, 608]].forEach((p, i) => {
      const sheep = this.makeSheep();
      sheep.position.set(mapX(p[0]), 0, mapZ(p[1]));
      sheep.userData.home = { x: p[0], y: p[1] };
      sheep.userData.phase = i * 1.7;
      this.markPick(sheep, { type: "sheep", id: "sheep-" + i });
      this.hood.add(sheep);
      this.sheep.push(sheep);
    });
    this.pet = null;
    this.yardPets = [];
    this.nursery = null;
    this.toddler = null;
    this.hearts = [];
    this.confetti = [];
  }

  markPick(mesh, info) {
    mesh.userData.pick = info;
    mesh.traverse((o) => { o.userData.pick = info; });
    this.pickables.push(mesh);
    return mesh;
  }

  cutawayWalls(g, w, d, h, color) {
    const back = box(w, h, 0.16, color);
    back.position.set(0, h / 2, -d / 2);
    g.add(back);
    const left = box(0.16, h, d, color);
    left.position.set(-w / 2, h / 2, 0);
    g.add(left);
    const right = box(0.16, h * 0.42, d, color);
    right.position.set(w / 2, h * 0.21, 0);
    g.add(right);
  }

  addFountain(x, z) {
    const g = new THREE.Group();
    const base = cyl(1.7, 1.9, 0.38, 0xcfc3ae, 28);
    base.position.set(0, 0.19, 0);
    g.add(base);
    const water = new THREE.Mesh(
      new THREE.CylinderGeometry(1.35, 1.35, 0.12, 28),
      new THREE.MeshStandardMaterial({ color: 0x7ec8e3, transparent: true, opacity: 0.78, roughness: 0.12, metalness: 0.22, emissive: 0x4aa8c8, emissiveIntensity: 0.12 })
    );
    water.position.set(0, 0.4, 0);
    water.userData.water = true;
    this.waterMeshes.push(water);
    g.add(water);
    const stem = cyl(0.12, 0.16, 0.9, 0xd9c7a4);
    stem.position.set(0, 0.85, 0);
    g.add(stem);
    const bowl = cyl(0.55, 0.42, 0.16, 0xe7d7b8);
    bowl.position.set(0, 1.28, 0);
    g.add(bowl);
    for (let i = 0; i < 10; i++) {
      const drop = new THREE.Mesh(
        new THREE.SphereGeometry(0.045, 8, 8),
        new THREE.MeshStandardMaterial({ color: 0xd7f3ff, transparent: true, opacity: 0.8 })
      );
      drop.userData.phase = i / 10;
      this.fountainBits.push(drop);
      g.add(drop);
    }
    g.position.set(x, 0, z);
    this.markPick(g, { type: "fountain" });
    this.hood.add(g);
  }

  makeTree(x, z, s) {
    const g = new THREE.Group();
    const birch = Math.abs(Math.round(x + z)) % 2 === 0;
    const trunk = cyl(0.08 * s, 0.12 * s, 1.7 * s, birch ? 0xf2efe6 : 0x6b4a32, 8);
    trunk.position.y = 0.85 * s;
    g.add(trunk);
    if (birch) {
      for (let i = 0; i < 4; i++) {
        const mark = box(0.1 * s, 0.04 * s, 0.02 * s, 0x3d3a36);
        mark.position.set(0.05 * s, 0.45 * s + i * 0.28 * s, 0.06 * s);
        g.add(mark);
      }
    }
    const leafColor = birch ? 0x7faf62 : 0x2f6b45;
    const canopy = [
      [0, 1.92, 0, 0.78, leafColor],
      [0.34, 1.68, 0.1, 0.5, birch ? 0x9bc47a : 0x3d8a58],
      [-0.3, 1.7, -0.08, 0.46, birch ? 0x8fbf70 : 0x356f4c],
      [0.08, 2.18, -0.16, 0.4, birch ? 0xa8cc86 : 0x4a8a58],
      [-0.12, 1.52, 0.22, 0.34, birch ? 0x74a85c : 0x2a5c3c]
    ];
    canopy.forEach((part) => {
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(part[3] * s, 12, 10), mat(part[4], { roughness: 0.88 }));
      leaf.position.set(part[0] * s, part[1] * s, part[2] * s);
      leaf.scale.set(1.05, 0.86, 1);
      leaf.castShadow = true;
      g.add(leaf);
    });
    g.position.set(x, 0, z);
    return g;
  }

  glassMat() {
    return new THREE.MeshStandardMaterial({
      color: 0xc5e4f2,
      transparent: true,
      opacity: 0.42,
      roughness: 0.08,
      metalness: 0.35
    });
  }

  nordicWindow(w, h) {
    const g = new THREE.Group();
    const frame = box(w, h, 0.08, 0x1c1c1c);
    g.add(frame);
    const glass = new THREE.Mesh(new THREE.BoxGeometry(w - 0.1, h - 0.1, 0.04), this.glassMat());
    glass.position.z = 0.03;
    g.add(glass);
    const mullV = box(0.04, h - 0.12, 0.05, 0x1c1c1c);
    mullV.position.z = 0.05;
    g.add(mullV);
    const mullH = box(w - 0.12, 0.04, 0.05, 0x1c1c1c);
    mullH.position.z = 0.05;
    g.add(mullH);
    return g;
  }

  cladWall(w, h, d, color, vertical) {
    const g = new THREE.Group();
    const base = box(w, h, d, color);
    base.position.y = h / 2;
    g.add(base);
    const count = vertical ? Math.max(6, Math.round(w / 0.28)) : Math.max(5, Math.round(h / 0.22));
    for (let i = 0; i < count; i++) {
      if (vertical) {
        const slat = box(0.08, h - 0.04, d + 0.03, color);
        slat.position.set(-w / 2 + 0.16 + i * ((w - 0.2) / Math.max(1, count - 1)), h / 2, 0);
        g.add(slat);
      } else {
        const board = box(w + 0.02, 0.08, d + 0.03, color);
        board.position.set(0, 0.16 + i * ((h - 0.2) / Math.max(1, count - 1)), 0);
        g.add(board);
      }
    }
    return g;
  }

  makeDogBed() {
    const g = new THREE.Group();
    const rim = cyl(0.42, 0.46, 0.12, 0x8a5a32, 18);
    rim.position.y = 0.06;
    g.add(rim);
    const cushion = cyl(0.34, 0.34, 0.08, 0xe7d3b0, 18);
    cushion.position.y = 0.12;
    g.add(cushion);
    const bowl = cyl(0.12, 0.14, 0.08, 0xdfe7ea, 14);
    bowl.position.set(0.58, 0.05, 0.08);
    g.add(bowl);
    const water = cyl(0.09, 0.09, 0.02, 0x8ecae6, 12);
    water.position.set(0.58, 0.09, 0.08);
    g.add(water);
    return g;
  }

  pendant() {
    const g = new THREE.Group();
    const cord = cyl(0.015, 0.015, 0.45, 0x2a2a2a, 6);
    cord.position.y = 2.55;
    g.add(cord);
    const shade = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 12, 10),
      new THREE.MeshStandardMaterial({ color: 0xfff1d2, emissive: 0xffc978, emissiveIntensity: 0.7, roughness: 0.4 })
    );
    shade.position.y = 2.28;
    g.add(shade);
    const light = new THREE.PointLight(0xffd7a1, 0.7, 6);
    light.position.y = 2.2;
    g.add(light);
    return g;
  }

  makeDeck(w, d, color) {
    const g = new THREE.Group();
    const deck = box(w, 0.1, d, color);
    deck.position.y = 0.08;
    g.add(deck);
    const chair = box(0.55, 0.08, 0.55, 0xd8c3a0);
    chair.position.set(-0.7, 0.28, 0.1);
    g.add(chair);
    const chair2 = chair.clone();
    chair2.position.x = 0.7;
    g.add(chair2);
    return g;
  }

  makeLamp(x, z) {
    const g = new THREE.Group();
    const pole = cyl(0.05, 0.07, 2.4, 0x3d4a52, 8);
    pole.position.y = 1.2;
    g.add(pole);
    const lamp = new THREE.Mesh(
      new THREE.SphereGeometry(0.17, 14, 12),
      new THREE.MeshStandardMaterial({ color: 0xfff4d2, emissive: 0xffc978, emissiveIntensity: 1.15, roughness: 0.28 })
    );
    lamp.position.y = 2.45;
    g.add(lamp);
    const glow = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 12, 10),
      new THREE.MeshBasicMaterial({ color: 0xffe2a8, transparent: true, opacity: 0.18, depthWrite: false })
    );
    glow.position.y = 2.45;
    g.add(glow);
    const light = new THREE.PointLight(0xffd7a0, 0.85, 8.5);
    light.position.y = 2.4;
    g.add(light);
    g.position.set(x, 0, z);
    return g;
  }

  makeBench(x, z, rot) {
    const g = new THREE.Group();
    const seat = box(1.4, 0.08, 0.42, 0x8a5a32);
    seat.position.y = 0.42;
    g.add(seat);
    const back = box(1.4, 0.42, 0.08, 0x8a5a32);
    back.position.set(0, 0.66, -0.18);
    g.add(back);
    g.position.set(x, 0, z);
    g.rotation.y = rot;
    this.markPick(g, { type: "bench", id: "bench-" + Math.round(x * 10) + "-" + Math.round(z * 10) });
    this.addHitPad(g, 0.9, 0.5, 0.5);
    return g;
  }

  addFlowers(x, z, color, pickType) {
    const g = new THREE.Group();
    const planter = box(0.92, 0.16, 0.42, 0xc4a574);
    planter.position.set(0.28, 0.08, 0.1);
    g.add(planter);
    const soil = box(0.82, 0.04, 0.32, 0x6b4a32);
    soil.position.set(0.28, 0.16, 0.1);
    g.add(soil);
    for (let i = 0; i < 9; i++) {
      const stem = cyl(0.012, 0.012, 0.16, 0x3f7d4c, 6);
      const px = 0.02 + (i % 5) * 0.14;
      const pz = 0.02 + Math.floor(i / 5) * 0.16;
      stem.position.set(px, 0.24, pz);
      g.add(stem);
      const bloom = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), mat(i % 3 ? color : 0xfff6ea, { roughness: 0.55 }));
      bloom.position.set(px, 0.34, pz);
      g.add(bloom);
    }
    g.position.set(x, 0, z);
    if (pickType) this.markPick(g, { type: pickType });
    this.hood.add(g);
  }

  addHomeSet(g, house, sofaColor, bedColor) {
    const sofa = this.makeSofa(sofaColor);
    sofa.position.set(-1.6, 0, 0.25);
    this.markPick(sofa, { type: "sofa", house: house });
    g.add(sofa);
    const tv = this.makeTv();
    tv.position.set(-1.6, 0, -1.55);
    this.markPick(tv, { type: "tv", house: house });
    g.add(tv);
    const bed = box(1.8, 0.4, 2.2, bedColor);
    bed.position.set(2.05, 0.28, -1.15);
    this.markPick(bed, { type: "bed", house: house });
    g.add(bed);
    const fridge = box(0.7, 1.6, 0.7, 0xdfe7ea);
    fridge.position.set(-2.7, 0.8, -1.85);
    this.markPick(fridge, { type: "fridge", house: house });
    g.add(fridge);
    const shower = this.makeShower();
    shower.position.set(2.55, 0, 1.35);
    this.markPick(shower, { type: "shower", house: house });
    g.add(shower);
    const stereo = this.makeStereo();
    stereo.position.set(0.15, 0, 1.55);
    this.markPick(stereo, { type: "stereo", house: house });
    g.add(stereo);
  }

  makeTv() {
    const g = new THREE.Group();
    const stand = box(1.3, 0.28, 0.38, 0x3d4a52);
    stand.position.y = 0.14;
    g.add(stand);
    const screen = box(1.2, 0.72, 0.08, 0x1d3340);
    screen.position.set(0, 0.68, 0);
    g.add(screen);
    const glow = new THREE.Mesh(
      new THREE.BoxGeometry(1.08, 0.58, 0.02),
      new THREE.MeshStandardMaterial({ color: 0x8ecae6, emissive: 0x3a7ca5, emissiveIntensity: 0.55 })
    );
    glow.position.set(0, 0.68, 0.05);
    g.add(glow);
    return g;
  }

  makeToilet() {
    const g = new THREE.Group();
    const bowl = cyl(0.26, 0.2, 0.36, 0xffffff, 18);
    bowl.position.y = 0.26;
    g.add(bowl);
    const seat = cyl(0.28, 0.28, 0.05, 0xf7fbff, 18);
    seat.position.y = 0.46;
    g.add(seat);
    const tank = box(0.46, 0.48, 0.2, 0xffffff);
    tank.position.set(0, 0.7, -0.26);
    g.add(tank);
    const lid = cyl(0.26, 0.26, 0.035, 0xffffff, 18);
    lid.position.set(0, 0.5, 0.02);
    g.add(lid);
    return g;
  }

  makeShower() {
    const g = new THREE.Group();
    const stall = box(1.05, 1.7, 1.05, 0xd7eef5, { transparent: true, opacity: 0.55 });
    stall.position.y = 0.85;
    g.add(stall);
    const tray = box(1.1, 0.08, 1.1, 0xf4f7f8);
    tray.position.y = 0.04;
    g.add(tray);
    return g;
  }

  makeSink() {
    const g = new THREE.Group();
    const cabinet = box(0.62, 0.72, 0.42, 0xf7f4ee);
    cabinet.position.y = 0.36;
    g.add(cabinet);
    const basin = box(0.5, 0.08, 0.32, 0xd5dde2);
    basin.position.y = 0.76;
    g.add(basin);
    const tap = cyl(0.025, 0.025, 0.22, 0xc5ced4, 10);
    tap.position.set(0, 0.9, -0.1);
    g.add(tap);
    return g;
  }

  makeStereo() {
    const g = new THREE.Group();
    const body = box(0.7, 0.42, 0.32, 0x243040);
    body.position.y = 0.21;
    g.add(body);
    const speaker = cyl(0.1, 0.1, 0.06, 0xc4922a, 12);
    speaker.rotation.x = Math.PI / 2;
    speaker.position.set(0, 0.24, 0.18);
    g.add(speaker);
    return g;
  }

  makeVilla(x, z, house, roofColor, sofaColor) {
    const einar = house === "gerd" || house === "einar";
    const g = new THREE.Group();
    const floor = box(7.4, 0.12, 5.6, einar ? 0xd8c09a : 0xe4d2b0);
    floor.position.y = 0.06;
    g.add(floor);
    const plaster = einar ? 0xf4ece3 : 0xf6f1e8;
    const timber = einar ? 0xc4a574 : 0xd7b48a;
    const back = this.cladWall(7.4, 3.15, 0.16, plaster, false);
    back.position.set(0, 0, -2.8);
    g.add(back);
    const left = this.cladWall(0.16, 3.15, 5.6, timber, true);
    left.position.set(-3.7, 0, 0);
    g.add(left);
    const right = this.cladWall(0.16, 1.35, 5.6, timber, true);
    right.position.set(3.7, 0, 0);
    g.add(right);
    const oakBand = box(7.5, 0.18, 0.2, einar ? 0xc4a574 : 0xe8d3ae);
    oakBand.position.set(0, 3.05, -2.72);
    g.add(oakBand);
    const win = this.nordicWindow(einar ? 2.4 : 2.8, 2.15);
    win.position.set(-1.5, 1.55, -2.68);
    g.add(win);
    const win2 = this.nordicWindow(1.6, 2.15);
    win2.position.set(1.7, 1.55, -2.68);
    g.add(win2);
    const roof = box(8.4, 0.14, 6.6, roofColor || (einar ? 0x8d5a45 : 0x3a332c));
    roof.position.set(0.35, 3.28, -0.15);
    roof.rotation.x = einar ? -0.12 : -0.06;
    g.add(roof);
    if (einar) {
      const ridge = box(8.2, 0.1, 0.18, 0x6e4334);
      ridge.position.set(0, 3.55, -0.2);
      g.add(ridge);
    }
    const deck = this.makeDeck(4.2, 1.8, einar ? 0xc4b49a : 0xc4a574);
    deck.position.set(0.2, 0, 3.5);
    g.add(deck);
    this.addHomeSet(g, house || "stine", sofaColor || 0x3d7a5a, 0xf4efe6);
    const lamp = this.pendant();
    lamp.position.set(-0.4, 0, -0.2);
    g.add(lamp);
    const door = box(1.05, 2.15, 0.1, einar ? 0xa56b45 : 0x8a5a32);
    door.position.set(0.15, 1.08, 2.78);
    this.markPick(door, { type: "door", house: house || "stine" });
    g.add(door);
    g.position.set(x, 0, z);
    return g;
  }

  makeCastle(x, z) {
    const g = new THREE.Group();
    const floor = box(7.6, 0.12, 5.8, 0xf6d0de);
    floor.position.y = 0.06;
    g.add(floor);
    const back = this.cladWall(7.6, 3.3, 0.2, 0xf3c2d4, false);
    back.position.set(0, 0, -2.9);
    g.add(back);
    const left = this.cladWall(0.2, 3.3, 5.8, 0xf0b7cc, false);
    left.position.set(-3.8, 0, 0);
    g.add(left);
    const right = this.cladWall(0.2, 1.4, 5.8, 0xf0b7cc, false);
    right.position.set(3.8, 0, 0);
    g.add(right);
    [[-3.3, -2.3], [3.3, -2.3]].forEach((p) => {
      const turret = cyl(0.62, 0.82, 4.8, 0xf4bdd0, 16);
      turret.position.set(p[0], 2.4, p[1]);
      g.add(turret);
      const band = cyl(0.7, 0.7, 0.12, 0xe0c36a, 16);
      band.position.set(p[0], 4.55, p[1]);
      g.add(band);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.92, 1.55, 16), mat(0xe27aa3));
      cone.position.set(p[0], 5.4, p[1]);
      cone.castShadow = true;
      g.add(cone);
      const finial = cyl(0.04, 0.04, 0.45, 0xe0c36a, 8);
      finial.position.set(p[0], 6.35, p[1]);
      g.add(finial);
    });
    const arch = this.nordicWindow(1.3, 1.7);
    arch.position.set(-1.4, 1.7, -2.76);
    g.add(arch);
    const arch2 = this.nordicWindow(1.3, 1.7);
    arch2.position.set(1.4, 1.7, -2.76);
    g.add(arch2);
    const balcony = box(2.2, 0.08, 0.7, 0xf7d7e4);
    balcony.position.set(0, 2.15, 2.95);
    g.add(balcony);
    const rail = box(2.2, 0.28, 0.06, 0xe0c36a);
    rail.position.set(0, 2.35, 3.25);
    g.add(rail);
    for (let i = 0; i < 6; i++) {
      const rose = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), mat(0xe27aa3));
      rose.position.set(-2.6 + i * 0.28, 0.7 + (i % 2) * 0.25, 2.95);
      g.add(rose);
    }
    this.addHomeSet(g, "karoline", 0xe27aa3, 0xfff4f8);
    const lamp = this.pendant();
    g.add(lamp);
    const door = box(1.25, 2.25, 0.12, 0xc45380);
    door.position.set(0, 1.12, 2.88);
    this.markPick(door, { type: "door", house: "karoline" });
    g.add(door);
    g.position.set(x, 0, z);
    return g;
  }

  makeHouseSign(text) {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 96;
    const g = canvas.getContext("2d");
    g.fillStyle = "#f7f1de";
    g.fillRect(0, 0, 256, 96);
    g.strokeStyle = "#8a6a32";
    g.lineWidth = 8;
    g.strokeRect(6, 6, 244, 84);
    g.fillStyle = "#5c4318";
    g.font = "700 52px sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(text, 128, 52);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.42), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7 }));
    return sign;
  }

  makeYellowHouse(x, z) {
    const g = new THREE.Group();
    const floor = box(7.4, 0.12, 5.6, 0xe2c49a);
    floor.position.y = 0.06;
    g.add(floor);
    const back = this.cladWall(7.4, 3.15, 0.16, 0xf3dc7a, false);
    back.position.set(0, 0, -2.8);
    g.add(back);
    const left = this.cladWall(0.16, 3.15, 5.6, 0xe8cc62, true);
    left.position.set(-3.7, 0, 0);
    g.add(left);
    const right = this.cladWall(0.16, 1.35, 5.6, 0xe8cc62, true);
    right.position.set(3.7, 0, 0);
    g.add(right);
    const band = box(7.5, 0.16, 0.2, 0xf7efd0);
    band.position.set(0, 3.05, -2.72);
    g.add(band);
    const win = this.nordicWindow(2.5, 2.05);
    win.position.set(-1.5, 1.55, -2.68);
    g.add(win);
    const win2 = this.nordicWindow(1.6, 2.05);
    win2.position.set(1.7, 1.55, -2.68);
    g.add(win2);
    const roof = box(8.4, 0.14, 6.6, 0xc4a15a);
    roof.position.set(0.3, 3.28, -0.12);
    roof.rotation.x = -0.08;
    g.add(roof);
    const ridge = box(8.2, 0.1, 0.16, 0x8a6a32);
    ridge.position.set(0.15, 3.52, -0.16);
    g.add(ridge);
    const deck = this.makeDeck(4.2, 1.8, 0xd8c49a);
    deck.position.set(0.15, 0, 3.5);
    g.add(deck);
    this.addHomeSet(g, "henry", 0xc4a574, 0xf7f1de);
    const lamp = this.pendant();
    lamp.position.set(-0.2, 0, -0.1);
    g.add(lamp);
    const door = box(1.05, 2.1, 0.1, 0x8a6a32);
    door.position.set(0.1, 1.06, 2.82);
    this.markPick(door, { type: "door", house: "henry" });
    g.add(door);
    const sign = this.makeHouseSign("Henry");
    sign.position.set(1.55, 1.85, 2.9);
    g.add(sign);
    const post = cyl(0.04, 0.05, 1.3, 0x8a6a32, 8);
    post.position.set(2.35, 0.65, 3.35);
    g.add(post);
    const yardSign = this.makeHouseSign("Henry");
    yardSign.position.set(2.35, 1.35, 3.38);
    g.add(yardSign);
    g.position.set(x, 0, z);
    return g;
  }

  makeWoodHouse(x, z) {
    const g = new THREE.Group();
    const floor = box(7.6, 0.12, 5.8, 0xd9c09a);
    floor.position.y = 0.06;
    g.add(floor);
    const back = this.cladWall(7.6, 3.15, 0.16, 0xc4a574, true);
    back.position.set(0, 0, -2.9);
    g.add(back);
    const left = this.cladWall(0.16, 3.15, 5.8, 0xb08968, true);
    left.position.set(-3.8, 0, 0);
    g.add(left);
    const right = this.cladWall(0.16, 1.35, 5.8, 0xb08968, true);
    right.position.set(3.8, 0, 0);
    g.add(right);
    const oakBand = box(7.7, 0.16, 0.2, 0xe8d3ae);
    oakBand.position.set(0, 3.05, -2.82);
    g.add(oakBand);
    const win = this.nordicWindow(2.5, 2.05);
    win.position.set(-1.55, 1.55, -2.78);
    g.add(win);
    const win2 = this.nordicWindow(1.7, 2.05);
    win2.position.set(1.75, 1.55, -2.78);
    g.add(win2);
    const roof = box(8.5, 0.14, 6.7, 0x5c3b28);
    roof.position.set(0.2, 3.28, -0.12);
    roof.rotation.x = -0.08;
    g.add(roof);
    const ridge = box(8.3, 0.1, 0.16, 0x3f281c);
    ridge.position.set(0.1, 3.52, -0.18);
    g.add(ridge);
    const chimney = box(0.48, 1.25, 0.48, 0xb08978);
    chimney.position.set(2.25, 3.85, -1.2);
    g.add(chimney);
    const deck = this.makeDeck(4.4, 1.8, 0xc4a574);
    deck.position.set(0.1, 0, 3.55);
    g.add(deck);
    this.addHomeSet(g, "sondre", 0x8a5a32, 0xf3ead7);
    const yardBed = this.makeDogBed();
    yardBed.position.set(2.55, 0, 2.15);
    g.add(yardBed);
    const lamp = this.pendant();
    lamp.position.set(-0.3, 0, -0.15);
    g.add(lamp);
    const door = box(1.1, 2.15, 0.1, 0x8a5a32);
    door.position.set(0.1, 1.08, 2.88);
    this.markPick(door, { type: "door", house: "sondre" });
    g.add(door);
    g.position.set(x, 0, z);
    return g;
  }

  makeBank(x, z) {
    const g = new THREE.Group();
    const floor = box(7.6, 0.12, 5.6, 0xe8e0d2);
    floor.position.y = 0.06;
    g.add(floor);
    const back = this.cladWall(7.6, 3.25, 0.18, 0xe7dfd0, false);
    back.position.set(0, 0, -2.8);
    g.add(back);
    const left = this.cladWall(0.18, 3.25, 5.6, 0xddd4c4, true);
    left.position.set(-3.8, 0, 0);
    g.add(left);
    for (let i = 0; i < 8; i++) {
      const slat = box(0.08, 2.8, 0.08, 0xc4a574);
      slat.position.set(-2.8 + i * 0.28, 1.5, 2.78);
      g.add(slat);
    }
    const glass = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.5, 0.05), this.glassMat());
    glass.position.set(1.6, 1.45, 2.78);
    g.add(glass);
    const sign = box(2.6, 0.38, 0.08, 0xc4a574);
    sign.position.set(0, 2.85, 2.82);
    g.add(sign);
    const roof = box(8.0, 0.16, 6.0, 0xd9d0c2);
    roof.position.set(0, 3.35, -0.1);
    g.add(roof);
    const counter = box(3.4, 0.95, 0.75, 0xc4a574);
    counter.position.set(0, 0.5, -1.35);
    this.markPick(counter, { type: "arve", house: "bank" });
    g.add(counter);
    const brass = box(3.5, 0.06, 0.82, 0xc4a574);
    brass.position.set(0, 1.02, -1.35);
    g.add(brass);
    const door = box(1.25, 2.2, 0.1, 0x8a6a3a);
    door.position.set(0, 1.1, 2.78);
    this.markPick(door, { type: "door", house: "bank" });
    g.add(door);
    g.position.set(x, 0, z);
    return g;
  }

  makeFireStation(x, z) {
    const g = new THREE.Group();
    const body = box(4.6, 2.6, 3.4, 0xa33b32);
    body.position.y = 1.3;
    g.add(body);
    const glass = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.2, 0.06), this.glassMat());
    glass.position.set(-1.1, 1.6, 1.72);
    g.add(glass);
    const door = box(1.5, 1.7, 0.08, 0xc62828);
    door.position.set(1.1, 0.9, 1.72);
    this.markPick(door, { type: "door", house: "brann" });
    g.add(door);
    const roof = box(4.9, 0.16, 3.7, 0x6e2a24);
    roof.position.y = 2.68;
    g.add(roof);
    g.position.set(x, 0, z);
    return g;
  }

  makeHospital(x, z) {
    const g = new THREE.Group();
    const body = box(3.8, 2.5, 3.0, 0xf7fbfc);
    body.position.y = 1.25;
    g.add(body);
    const cross = box(0.55, 0.16, 0.06, 0xc62828);
    cross.position.set(0, 2.0, 1.54);
    g.add(cross);
    const crossV = box(0.16, 0.55, 0.06, 0xc62828);
    crossV.position.set(0, 2.0, 1.54);
    g.add(crossV);
    const door = box(0.9, 1.6, 0.08, 0xd5e4ea);
    door.position.set(0, 0.85, 1.52);
    this.markPick(door, { type: "door", house: "sykehus" });
    g.add(door);
    g.position.set(x, 0, z);
    return g;
  }

  makeFireTruck(x, z) {
    const g = new THREE.Group();
    const body = box(1.8, 0.55, 0.7, 0xc62828);
    body.position.y = 0.5;
    g.add(body);
    const cab = box(0.55, 0.5, 0.68, 0xa31f1a);
    cab.position.set(0.7, 0.85, 0);
    g.add(cab);
    [[-0.55, 0.38], [0.55, 0.38], [-0.55, -0.38], [0.55, -0.38]].forEach((p) => {
      const wheel = cyl(0.16, 0.16, 0.1, 0x1c1c1c, 12);
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(p[0], 0.16, p[1]);
      g.add(wheel);
    });
    g.position.set(x, 0, z);
    return g;
  }

  makeFootballHouse(x, z) {
    const g = new THREE.Group();
    const ball = new THREE.Mesh(new THREE.SphereGeometry(3.15, 28, 20), mat(0xf7f7f4, { roughness: 0.48 }));
    ball.position.y = 2.55;
    ball.castShadow = true;
    g.add(ball);
    const patches = [
      [0, 1, 0], [0.85, 0.45, 0.4], [-0.8, 0.5, 0.35], [0.2, 0.35, -0.9],
      [-0.35, 0.2, 0.95], [0.95, -0.05, -0.35], [-0.95, 0.05, -0.25], [0.15, -0.55, 0.85]
    ];
    patches.forEach((p) => {
      const patch = new THREE.Mesh(new THREE.CircleGeometry(0.62, 5), mat(0x1a1d22));
      const dir = new THREE.Vector3(p[0], p[1], p[2]).normalize();
      patch.position.copy(dir.multiplyScalar(3.16)).add(new THREE.Vector3(0, 2.55, 0));
      patch.lookAt(patch.position.clone().add(dir));
      g.add(patch);
    });
    const door = box(1.15, 2.05, 0.16, 0x1f4d3a);
    door.position.set(0, 1.05, 3.05);
    this.markPick(door, { type: "door", house: "nusa" });
    g.add(door);
    const winL = this.nordicWindow(1.15, 0.9);
    winL.position.set(-1.55, 2.15, 2.55);
    g.add(winL);
    const winR = this.nordicWindow(1.15, 0.9);
    winR.position.set(1.55, 2.15, 2.55);
    g.add(winR);
    g.position.set(x, 0, z);
    return g;
  }

  makePitch(x, z) {
    const g = new THREE.Group();
    const turf = box(5.4, 0.06, 7.2, 0x3f9a4a);
    turf.position.y = 0.03;
    g.add(turf);
    const lineMat = 0xf4f7f2;
    const mid = box(5.1, 0.02, 0.06, lineMat);
    mid.position.y = 0.07;
    g.add(mid);
    const circle = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.03, 8, 24), mat(lineMat));
    circle.rotation.x = Math.PI / 2;
    circle.position.y = 0.08;
    g.add(circle);
    [[-2.45, 0], [2.45, 0]].forEach((p) => {
      const side = box(0.06, 0.02, 6.9, lineMat);
      side.position.set(p[0], 0.07, 0);
      g.add(side);
    });
    const goal = new THREE.Group();
    const postL = cyl(0.05, 0.05, 1.35, 0xf4f7f2, 8);
    postL.position.set(-0.85, 0.68, 0);
    goal.add(postL);
    const postR = postL.clone();
    postR.position.x = 0.85;
    goal.add(postR);
    const bar = cyl(0.045, 0.045, 1.8, 0xf4f7f2, 8);
    bar.rotation.z = Math.PI / 2;
    bar.position.y = 1.35;
    goal.add(bar);
    const net = box(1.7, 1.2, 0.7, 0xe8eef2, { transparent: true, opacity: 0.35 });
    net.position.set(0, 0.65, -0.4);
    goal.add(net);
    goal.position.set(0, 0, -3.15);
    g.add(goal);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), mat(0xf7f7f4));
    ball.position.set(0.15, 0.24, 1.3);
    g.add(ball);
    const spot = new THREE.Mesh(new THREE.CircleGeometry(0.08, 10), mat(0x1a1d22));
    spot.rotation.x = -Math.PI / 2;
    spot.position.set(0.2, 0.3, 1.42);
    g.add(spot);
    this.football = ball;
    this.markPick(g, { type: "pitch", id: "pitch" });
    ball.userData.pick = { type: "ball", id: "ball" };
    g.position.set(x, 0, z);
    return g;
  }

  makePool(x, z) {
    const g = new THREE.Group();
    const coping = box(3.3, 0.16, 2.3, 0xd9c7a4);
    coping.position.y = 0.08;
    g.add(coping);
    const water = new THREE.Mesh(
      new THREE.BoxGeometry(2.9, 0.12, 1.9),
      new THREE.MeshStandardMaterial({ color: 0x3ec6d8, transparent: true, opacity: 0.82, roughness: 0.1, metalness: 0.18, emissive: 0x2aa8bc, emissiveIntensity: 0.14 })
    );
    water.position.y = 0.12;
    water.userData.water = true;
    this.waterMeshes.push(water);
    g.add(water);
    const ladder = new THREE.Group();
    [-0.16, 0.16].forEach((sx) => {
      const rail = cyl(0.025, 0.025, 0.7, 0xd5dde2, 8);
      rail.position.set(sx, 0.4, 0);
      ladder.add(rail);
    });
    [0.22, 0.42].forEach((yy) => {
      const rung = box(0.36, 0.03, 0.03, 0xd5dde2);
      rung.position.set(0, yy, 0);
      ladder.add(rung);
    });
    ladder.position.set(1.15, 0, 0.85);
    g.add(ladder);
    const lounger = box(0.7, 0.12, 1.5, 0xf4efe6);
    lounger.position.set(-2.05, 0.18, 0.1);
    g.add(lounger);
    const back = box(0.7, 0.45, 0.1, 0xe7d7c3);
    back.position.set(-2.05, 0.4, -0.6);
    back.rotation.x = -0.4;
    g.add(back);
    this.markPick(g, { type: "pool", id: "pool" });
    g.position.set(x, 0, z);
    return g;
  }

  makeSheep() {
    const g = new THREE.Group();
    const wool = 0xf7f4ee;
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.38, 12, 10), mat(wool, { roughness: 0.95 }));
    body.scale.set(1.15, 0.95, 1.35);
    body.position.y = 0.48;
    g.add(body);
    [[-0.22, 0.62, 0.1], [0.2, 0.64, -0.08], [0, 0.72, 0.16], [-0.08, 0.58, -0.22]].forEach((p) => {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), mat(wool, { roughness: 0.95 }));
      puff.position.set(p[0], p[1], p[2]);
      g.add(puff);
    });
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), mat(0x3a332c));
    head.position.set(0, 0.52, 0.42);
    g.add(head);
    const earL = box(0.08, 0.05, 0.12, 0x2c2824);
    earL.position.set(-0.14, 0.6, 0.4);
    g.add(earL);
    const earR = earL.clone();
    earR.position.x = 0.14;
    g.add(earR);
    [[-0.14, 0.16], [0.14, 0.16], [-0.14, -0.16], [0.14, -0.16]].forEach((p) => {
      const leg = cyl(0.035, 0.03, 0.28, 0x2c2824, 8);
      leg.position.set(p[0], 0.14, p[1]);
      g.add(leg);
    });
    return g;
  }

  makePug() {
    const g = new THREE.Group();
    const fur = 0xd7b48a;
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.26, 16, 12), mat(fur, { roughness: 0.64 }));
    body.scale.set(1.15, 0.95, 1.2);
    body.position.y = 0.3;
    g.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 12), mat(fur, { roughness: 0.58 }));
    head.scale.set(1.05, 0.95, 1);
    head.position.set(0, 0.46, 0.24);
    g.add(head);
    const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 10), mat(0x2c2824, { roughness: 0.45 }));
    muzzle.scale.set(1.15, 0.85, 0.75);
    muzzle.position.set(0, 0.4, 0.38);
    g.add(muzzle);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 8), mat(0x1a1410));
    nose.position.set(0, 0.41, 0.45);
    g.add(nose);
    g.add(this.dogEye(-0.07, 0.5, 0.36));
    g.add(this.dogEye(0.07, 0.5, 0.36));
    [[-0.14, 0.4], [0.14, -0.4]].forEach((p) => {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), mat(0x3a332c, { roughness: 0.7 }));
      ear.scale.set(0.7, 0.45, 1.1);
      ear.position.set(p[0], 0.56, 0.2);
      ear.rotation.z = p[1];
      g.add(ear);
    });
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.018, 8, 16), mat(0xf2a0b8));
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0.36, 0.14);
    g.add(collar);
    const tail = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.028, 8, 14), mat(fur));
    tail.position.set(0, 0.4, -0.28);
    g.add(tail);
    [[-0.12, 0.1], [0.12, 0.1], [-0.12, -0.1], [0.12, -0.1]].forEach((p) => {
      const leg = cyl(0.048, 0.042, 0.16, fur, 10);
      leg.position.set(p[0], 0.08, p[1]);
      g.add(leg);
    });
    g.userData.tail = tail;
    return g;
  }

  makeDachshund() {
    const g = new THREE.Group();
    const fur = 0x8a4b2a;
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 10), mat(fur, { roughness: 0.6 }));
    body.scale.set(2.6, 0.85, 0.95);
    body.position.set(0, 0.22, 0);
    g.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 10), mat(fur, { roughness: 0.55 }));
    head.position.set(0.38, 0.3, 0);
    g.add(head);
    const snout = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), mat(0x6b3a22, { roughness: 0.5 }));
    snout.scale.set(1.5, 0.7, 0.8);
    snout.position.set(0.5, 0.27, 0);
    g.add(snout);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6), mat(0x1a1410));
    nose.position.set(0.57, 0.28, 0);
    g.add(nose);
    g.add(this.dogEye(0.44, 0.34, 0.05));
    g.add(this.dogEye(0.44, 0.34, -0.05));
    [[0.1], [-0.1]].forEach((p) => {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), mat(0x6b3a22, { roughness: 0.68 }));
      ear.scale.set(0.45, 1.35, 0.7);
      ear.position.set(0.34, 0.26, p[0]);
      g.add(ear);
    });
    const tail = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), mat(fur));
    tail.scale.set(2.6, 0.6, 0.6);
    tail.position.set(-0.4, 0.28, 0);
    g.add(tail);
    [[-0.18, 0.07], [0.16, 0.07], [-0.18, -0.07], [0.16, -0.07]].forEach((p) => {
      const leg = cyl(0.028, 0.024, 0.12, 0x6b3a22, 8);
      leg.position.set(p[0], 0.06, p[1]);
      g.add(leg);
    });
    g.userData.tail = tail;
    return g;
  }

  spawnYardPet(opts) {
    this.yardPets = this.yardPets || [];
    const existing = this.yardPets.find((p) => p.id === opts.id);
    if (existing) this.scene.remove(existing.root);
    this.yardPets = this.yardPets.filter((p) => p.id !== opts.id);
    const root = opts.kind === "pug" ? this.makePug() : this.makeDachshund();
    root.scale.setScalar(1.45);
    root.userData.pick = { type: "dog", id: opts.id };
    root.traverse((o) => { o.userData.pick = root.userData.pick; });
    this.scene.add(root);
    const pet = { id: opts.id, root };
    this.yardPets.push(pet);
    this.placeYardPet(pet, opts.x, opts.y, opts.zone);
    return pet;
  }

  placeYardPet(pet, x, y, zone) {
    if (!pet) return;
    const indoor = zone && zone !== "hood";
    const px = indoor ? (x - 320) * 0.016 : mapX(x);
    const pz = indoor ? (y - 360) * 0.016 : mapZ(y);
    pet.root.position.set(px, 0, pz);
    pet.root.visible = !this.playerZone || zone === this.playerZone;
  }

  updateYardPets(list) {
    (list || []).forEach((pet) => {
      const live = (this.yardPets || []).find((p) => p.id === pet.id);
      if (!live) return;
      const prev = live.root.position.clone();
      this.placeYardPet(live, pet.x, pet.y, pet.zone);
      const dx = live.root.position.x - prev.x;
      const dz = live.root.position.z - prev.z;
      if (Math.hypot(dx, dz) > 0.004) live.root.rotation.y = Math.atan2(dx, dz);
      if (live.root.userData.tail) live.root.userData.tail.rotation.y = Math.sin(performance.now() / 90) * 0.6;
    });
  }

  placeSheep(list) {
    (list || []).forEach((info, i) => {
      const sheep = (this.sheep || [])[i];
      if (!sheep || !info) return;
      const prev = sheep.position.clone();
      sheep.position.x = mapX(info.x);
      sheep.position.z = mapZ(info.y);
      const dx = sheep.position.x - prev.x;
      const dz = sheep.position.z - prev.z;
      if (Math.hypot(dx, dz) > 0.002) sheep.rotation.y = Math.atan2(dx, dz);
    });
  }

  tickSheep(t) {
    (this.sheep || []).forEach((sheep) => {
      sheep.position.y = Math.abs(Math.sin(t * 1.4 + sheep.userData.phase)) * 0.03;
    });
  }

  tickWater(t) {
    (this.waterMeshes || []).forEach((water, i) => {
      if (!water.material) return;
      water.material.opacity = 0.72 + Math.sin(t * 1.6 + i) * 0.08;
      if (water.material.emissive) {
        water.material.emissive.setHex(0x7ec8e3);
        water.material.emissiveIntensity = 0.12 + Math.sin(t * 2.1 + i) * 0.06;
      }
      water.position.y = (water.userData.baseY == null ? (water.userData.baseY = water.position.y) : water.userData.baseY) + Math.sin(t * 1.8 + i) * 0.012;
    });
    if (this.sailboat) {
      this.sailboat.position.y = this.sailboat.userData.baseY + Math.sin(t * 1.4) * 0.06;
      this.sailboat.rotation.z = Math.sin(t * 1.1) * 0.04;
      this.sailboat.rotation.y = Math.sin(t * 0.35) * 0.08;
    }
  }

  kickBall() {
    if (!this.football) return;
    this.ballKickUntil = performance.now() + 900;
    this.ballFrom = this.football.position.clone();
  }

  tickBall() {
    if (!this.football || !this.ballKickUntil) return;
    const left = this.ballKickUntil - performance.now();
    if (left <= 0) {
      this.football.position.set(0.15, 0.24, 1.3);
      this.ballKickUntil = 0;
      return;
    }
    const t = 1 - left / 900;
    this.football.position.set(0.15 * (1 - t), 0.24 + Math.sin(t * Math.PI) * 0.7, 1.3 - t * 4.2);
  }

  buildInterior(kind, items, houseId) {
    this.pickables = this.pickables.filter((mesh) => {
      let p = mesh;
      while (p) {
        if (p === this.hood) return true;
        p = p.parent;
      }
      return false;
    });
    while (this.room.children.length) this.room.remove(this.room.children[0]);
    this.cinemaScreen = null;
    const finish = this.buildFinish || {};
    const floorColor = finish.floor || (kind === "castle" ? 0xf3c6d6 : kind === "bank" ? 0xe8e0d2 : kind === "hospital" ? 0xf4f7f8 : kind === "fire" ? 0xe8ddd2 : kind === "cinema" ? 0x2a1c22 : kind === "library" ? 0xc9a36a : kind === "cafe" ? 0xd8c09a : houseId === "gerd" ? 0xd8c09a : houseId === "stine" ? 0xe8e2d8 : houseId === "nusa" ? 0xd5dbe0 : houseId === "henry" ? 0xe6d3a4 : 0xd7b48a);
    const wallColor = finish.wall || (kind === "castle" ? 0xffe4ef : kind === "bank" ? 0xf3eee4 : kind === "hospital" ? 0xf7fbfc : kind === "fire" ? 0xf3e6dc : kind === "cinema" ? 0x241820 : kind === "library" ? 0xf3ead8 : kind === "cafe" ? 0xf6efe4 : houseId === "gerd" ? 0xf6efe6 : houseId === "stine" ? 0xf4f1ec : houseId === "nusa" ? 0xeef2f4 : houseId === "henry" ? 0xf8efc8 : 0xf7f3ec);
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(12, 12),
      new THREE.MeshStandardMaterial({ map: kind === "bank" ? null : woodTex(), color: floorColor, roughness: 0.62 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.room.add(floor);
    this.ground = floor;
    const back = box(12, 3.4, 0.18, wallColor);
    back.position.set(0, 1.7, -5.9);
    this.room.add(back);
    const left = box(0.18, 3.4, 12, wallColor);
    left.position.set(-5.9, 1.7, 0);
    this.room.add(left);
    const rightCut = box(0.18, 0.22, 12, wallColor);
    rightCut.position.set(5.9, 0.11, 0);
    this.room.add(rightCut);
    const frontCut = box(12, 0.22, 0.18, wallColor);
    frontCut.position.set(0, 0.11, 5.9);
    this.room.add(frontCut);
    const trim = box(12, 0.12, 0.22, kind === "castle" ? 0xe27aa3 : 0xc4a574);
    trim.position.set(0, 3.3, -5.85);
    this.room.add(trim);
    const window = this.nordicWindow(2.0, 1.7);
    window.position.set(-3.7, 2.0, -5.78);
    this.room.add(window);
    const window2 = this.nordicWindow(2.0, 1.7);
    window2.position.set(3.85, 2.0, -5.78);
    this.room.add(window2);
    const art = box(1.05, 0.78, 0.05, 0xf7f1e4);
    art.position.set(0.15, 2.2, -5.78);
    this.room.add(art);
    const artInner = box(0.85, 0.58, 0.02, kind === "castle" ? 0xe27aa3 : 0x8aa4b5);
    artInner.position.set(0.15, 2.2, -5.74);
    this.room.add(artInner);
    const pendant = this.pendant();
    pendant.position.set(0, 0.4, 0.2);
    this.room.add(pendant);
    this.dressRoomShell(kind, houseId);
    const rug = this.makeRug(1.7, kind === "castle" ? 0xf0c2d4 : 0xd8c7a6);
    rug.position.set(-2.15, 0.03, -0.35);
    this.room.add(rug);
    if (kind === "plot") {
      this.dressPublicRoom("plot");
    } else if (kind === "library" || kind === "bar" || kind === "museum" || kind === "cinema" || kind === "cafe") {
      this.buildVenueInterior(kind, houseId);
      this.dressPublicRoom(kind);
    } else if (kind === "bank") {
      const counter = box(3.4, 1.05, 0.8, 0xc4a574);
      counter.position.set(0, 0.52, -1.2);
      this.markPick(counter, { type: "arve", house: "bank" });
      this.room.add(counter);
      const top = box(3.6, 0.08, 0.95, 0xd4b483);
      top.position.set(0, 1.08, -1.2);
      this.room.add(top);
      const plant = this.makePlant();
      plant.position.set(-3.6, 0, -3.4);
      this.room.add(plant);
      const vault = cyl(0.7, 0.7, 0.18, 0x8d99a0, 20);
      vault.rotation.x = Math.PI / 2;
      vault.position.set(3.4, 1.3, -5.6);
      this.markPick(vault, { type: "vault", house: "bank" });
      this.room.add(vault);
      const teller = box(3.2, 0.7, 0.08, 0xd5e4ea, { transparent: true, opacity: 0.45 });
      teller.position.set(0, 1.45, -0.85);
      this.room.add(teller);
      this.dressPublicRoom("bank");
    } else if (kind === "hospital") {
      const desk = box(2.4, 0.95, 0.7, 0xf7f4ee);
      desk.position.set(-1.6, 0.48, -2.4);
      this.markPick(desk, { type: "treat", house: "sykehus" });
      this.room.add(desk);
      const bed = box(1.6, 0.35, 0.8, 0xffffff);
      bed.position.set(2.2, 0.4, -1.6);
      this.markPick(bed, { type: "treat", house: "sykehus" });
      this.room.add(bed);
      const cabinet = box(0.7, 1.5, 0.4, 0xe7eef2);
      cabinet.position.set(3.8, 0.75, -3.6);
      this.markPick(cabinet, { type: "treat", house: "sykehus" });
      this.room.add(cabinet);
      const chart = box(0.5, 0.7, 0.04, 0xf7f4ee);
      chart.position.set(-3.4, 1.5, -5.7);
      this.markPick(chart, { type: "treat", house: "sykehus" });
      this.room.add(chart);
      const cross = box(0.5, 0.16, 0.04, 0xc62828);
      cross.position.set(0, 2.3, -5.75);
      this.room.add(cross);
      const crossV = box(0.16, 0.5, 0.04, 0xc62828);
      crossV.position.set(0, 2.3, -5.75);
      this.room.add(crossV);
      this.dressPublicRoom("hospital");
    } else if (kind === "fire") {
      const pole = cyl(0.06, 0.06, 2.6, 0xc0c6ca, 10);
      pole.position.set(2.4, 1.3, -2.2);
      this.room.add(pole);
      const locker = box(1.4, 1.8, 0.4, 0x8a2a22);
      locker.position.set(-2.6, 0.9, -3.6);
      this.room.add(locker);
      const bench = box(1.6, 0.35, 0.45, 0x5c3b28);
      bench.position.set(0.2, 0.2, 1.4);
      this.markPick(bench, { type: "drill", house: "brann" });
      this.room.add(bench);
      const hose = cyl(0.08, 0.08, 0.7, 0xc62828, 10);
      hose.rotation.z = Math.PI / 2;
      hose.position.set(1.5, 0.35, 1.5);
      this.markPick(hose, { type: "drill", house: "brann" });
      this.room.add(hose);
      const gear = box(0.4, 0.7, 0.2, 0xf0d36a);
      gear.position.set(-2.6, 1.3, -3.3);
      this.room.add(gear);
      this.dressPublicRoom("fire");
    } else {
      const house = houseId || (kind === "castle" ? "karoline" : "home");
      const sofaColor = kind === "castle" ? 0xe8b7c8 : houseId === "gerd" || houseId === "einar" ? 0xc4785a : 0xe7d7c3;
      const sofa = this.makeSofa(sofaColor);
      sofa.position.set(-2.35, 0, 0.35);
      sofa.rotation.y = Math.PI;
      this.markPick(sofa, { type: "sofa", house: house });
      this.addHitPad(sofa, 1.3, 0.7, 0.7);
      this.room.add(sofa);
      const tv = this.makeTv();
      tv.position.set(-2.35, 0, -1.85);
      this.markPick(tv, { type: "tv", house: house });
      this.addHitPad(tv, 0.9, 0.8, 0.4);
      this.room.add(tv);
      const bed = this.makeBed();
      bed.position.set(2.55, 0, -2.85);
      this.markPick(bed, { type: "bed", house: house });
      this.addHitPad(bed, 1.2, 0.7, 1.4);
      this.room.add(bed);
      const fridge = this.makeFridge();
      fridge.position.set(-4.7, 0, -4.15);
      this.markPick(fridge, { type: "fridge", house: house });
      this.addHitPad(fridge, 0.55, 1.0, 0.5);
      this.room.add(fridge);
      const kitchen = this.makeKitchen();
      kitchen.position.set(-2.85, 0, -4.2);
      this.markPick(kitchen, { type: "kitchen", house: house });
      this.addHitPad(kitchen, 1.4, 1.0, 0.55);
      this.room.add(kitchen);
      const dining = this.makeDining();
      dining.position.set(1.35, 0, 1.85);
      this.markPick(dining, { type: "dining", house: house });
      this.addHitPad(dining, 1.1, 0.8, 0.9);
      this.room.add(dining);
      const shower = this.makeShower();
      shower.position.set(4.35, 0, 2.85);
      this.markPick(shower, { type: "shower", house: house });
      this.addHitPad(shower, 0.8, 1.0, 0.8);
      this.room.add(shower);
      const bathFloor = box(2.8, 0.04, 2.4, 0xe7eef2);
      bathFloor.position.set(3.7, 0.03, 2.55);
      this.room.add(bathFloor);
      const toilet = this.makeToilet();
      toilet.position.set(3.05, 0, 2.35);
      this.markPick(toilet, { type: "toilet", house: house });
      this.addHitPad(toilet, 0.85, 1.05, 0.9);
      this.room.add(toilet);
      const sink = this.makeSink();
      sink.position.set(4.55, 0, 1.55);
      this.markPick(sink, { type: "sink", house: house });
      this.addHitPad(sink, 0.7, 0.9, 0.55);
      this.room.add(sink);
      const stereo = this.makeStereo();
      stereo.position.set(-0.15, 0, 2.85);
      this.markPick(stereo, { type: "stereo", house: house });
      this.room.add(stereo);
      const table = this.makeCoffeeTable();
      table.position.set(-2.35, 0, -0.75);
      this.room.add(table);
      const lamp = this.makeFloorLamp();
      lamp.position.set(1.85, 0, -3.35);
      this.room.add(lamp);
      const plant = this.makePlant();
      plant.position.set(-4.85, 0, -2.55);
      this.room.add(plant);
      const plant2 = this.makePlant();
      plant2.position.set(4.7, 0, -0.35);
      this.room.add(plant2);
      if (houseId === "sondre") {
        const dogBed = this.makeDogBed();
        dogBed.position.set(0.55, 0, 2.55);
        this.room.add(dogBed);
      }
      this.addHomeHobbies(house);
      this.dressHouseInterior(houseId);
      if (houseId === "nusa") {
        const trophy = cyl(0.12, 0.16, 0.42, 0xe0c36a, 12);
        trophy.position.set(-4.3, 0.55, -3.4);
        this.room.add(trophy);
        const cup = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), mat(0xf0d36a, { metalness: 0.45, roughness: 0.3 }));
        cup.position.set(-4.3, 0.86, -3.4);
        this.room.add(cup);
        const frame = box(0.7, 0.9, 0.05, 0xc4a574);
        frame.position.set(4.6, 1.7, -5.7);
        this.room.add(frame);
        const jersey = box(0.48, 0.62, 0.03, 0xba0c2f);
        jersey.position.set(4.6, 1.7, -5.66);
        this.room.add(jersey);
      }
    }
    (items || []).forEach((item) => {
      if (item.kind === "sofa") return;
      const mesh = this.makeDecor(item.kind);
      mesh.position.set((item.x - 320) * 0.016, item.kind === "rug" ? 0.03 : 0, (item.y - 360) * 0.016);
      mesh.rotation.y = item.rot || 0;
      mesh.userData.pick = { type: "placed", id: item.id, kind: item.kind };
      mesh.traverse((o) => { o.userData.pick = mesh.userData.pick; });
      this.room.add(mesh);
    });
  }

  dressHouseInterior(houseId) {
    if (houseId === "stine") {
      const island = box(1.8, 0.85, 0.8, 0xf4f1ec);
      island.position.set(-0.2, 0.42, -2.4);
      this.room.add(island);
      const top = box(1.9, 0.06, 0.9, 0xf7f7f4);
      top.position.set(-0.2, 0.88, -2.4);
      this.room.add(top);
      const art = box(1.3, 0.9, 0.04, 0x1c1c1c);
      art.position.set(1.6, 2.15, -5.75);
      this.room.add(art);
      const canvas = box(1.1, 0.7, 0.02, 0xc4785a);
      canvas.position.set(1.6, 2.15, -5.72);
      this.room.add(canvas);
      const arc = cyl(0.02, 0.02, 1.6, 0xc4a574, 8);
      arc.position.set(2.4, 1.3, 0.4);
      arc.rotation.z = 0.5;
      this.room.add(arc);
      this.makePlant().position.set(-4.6, 0, 1.8);
      const monstera = this.makePlant();
      monstera.position.set(4.5, 0, -2.2);
      monstera.scale.setScalar(1.25);
      this.room.add(monstera);
    } else if (houseId === "gerd") {
      const fire = box(1.3, 1.1, 0.4, 0x8d5a45);
      fire.position.set(3.6, 0.55, -5.4);
      this.room.add(fire);
      const glow = box(0.8, 0.45, 0.08, 0xe07a3a);
      glow.position.set(3.6, 0.45, -5.15);
      this.room.add(glow);
      const shelf = box(1.4, 1.8, 0.28, 0x8a5a32);
      shelf.position.set(-4.5, 0.9, -3.2);
      this.room.add(shelf);
      const chair = box(0.7, 0.55, 0.7, 0xc4785a);
      chair.position.set(3.2, 0.35, -2.2);
      this.room.add(chair);
    } else if (houseId === "karoline") {
      const canopy = box(1.8, 0.06, 1.6, 0xf7d0de);
      canopy.position.set(2.55, 1.7, -2.85);
      this.room.add(canopy);
      [[-0.8, -0.7], [0.8, -0.7], [-0.8, 0.7], [0.8, 0.7]].forEach((p) => {
        const post = cyl(0.03, 0.03, 1.6, 0xf4bdd0, 8);
        post.position.set(2.55 + p[0], 0.85, -2.85 + p[1]);
        this.room.add(post);
      });
      const vanity = box(1.1, 0.7, 0.4, 0xfff4f8);
      vanity.position.set(-3.6, 0.35, 1.6);
      this.room.add(vanity);
      const mirror = box(0.6, 0.7, 0.04, 0xd5e4ea);
      mirror.position.set(-3.6, 1.15, 1.4);
      this.room.add(mirror);
      for (let i = 0; i < 8; i++) {
        const light = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), mat(0xfff1c2, { emissive: 0xffd27a, emissiveIntensity: 0.8 }));
        light.position.set(-2.4 + i * 0.55, 2.6, -5.5);
        this.room.add(light);
      }
      const bedA = this.makeDogBed();
      bedA.position.set(-1.2, 0, 2.6);
      this.room.add(bedA);
      const bedB = this.makeDogBed();
      bedB.position.set(0.2, 0, 2.7);
      this.room.add(bedB);
    } else if (houseId === "sondre") {
      const section = box(2.2, 0.45, 0.8, 0xc4a574);
      section.position.set(-2.2, 0.3, 1.3);
      this.room.add(section);
      for (let i = 0; i < 3; i++) {
        const frame = box(0.45, 0.55, 0.04, 0x3d4a52);
        frame.position.set(-1.2 + i * 0.55, 2.15, -5.74);
        this.room.add(frame);
      }
      const hang = this.makePlant();
      hang.position.set(0.4, 1.6, -4.8);
      this.room.add(hang);
    } else if (houseId === "henry") {
      const art = box(1.15, 0.82, 0.04, 0x8a5a32);
      art.position.set(-1.4, 2.15, -5.74);
      this.room.add(art);
      const canvasArt = box(0.95, 0.62, 0.02, 0xd4a017);
      canvasArt.position.set(-1.4, 2.15, -5.71);
      this.room.add(canvasArt);
      const art2 = box(0.7, 0.9, 0.04, 0x6a4324);
      art2.position.set(0.2, 2.05, -5.74);
      this.room.add(art2);
      const plantA = this.makePlant();
      plantA.position.set(-4.6, 0, 1.7);
      this.room.add(plantA);
      const plantB = this.makePlant();
      plantB.position.set(4.5, 0, -1.8);
      plantB.scale.setScalar(1.2);
      this.room.add(plantB);
      const nook = box(1.5, 0.08, 0.7, 0xf4efe6);
      nook.position.set(1.35, 0.78, 1.85);
      this.room.add(nook);
    } else if (houseId === "nusa") {
      const screen = box(2.2, 1.2, 0.08, 0x1d3340);
      screen.position.set(-2.3, 1.3, -1.7);
      this.room.add(screen);
      const shelf = box(1.6, 0.12, 0.3, 0xc4a574);
      shelf.position.set(3.6, 1.5, -5.5);
      this.room.add(shelf);
    }
  }

  makeSofa(color) {
    const g = new THREE.Group();
    const fabric = color || 0xe7dcc8;
    [[-0.85, -0.32], [0.85, -0.32], [-0.85, 0.32], [0.85, 0.32]].forEach((p) => {
      const leg = cyl(0.035, 0.025, 0.22, 0xc4a574, 8);
      leg.position.set(p[0], 0.11, p[1]);
      g.add(leg);
    });
    const seat = new THREE.Mesh(new THREE.SphereGeometry(0.62, 16, 12), mat(fabric, { roughness: 0.78 }));
    seat.scale.set(1.7, 0.28, 0.78);
    seat.position.y = 0.36;
    seat.castShadow = true;
    g.add(seat);
    const cushion = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 10), mat(0xf3eadc, { roughness: 0.8 }));
    cushion.scale.set(1.15, 0.28, 0.9);
    cushion.position.set(-0.48, 0.5, 0.02);
    cushion.castShadow = true;
    g.add(cushion);
    const cushion2 = cushion.clone();
    cushion2.position.x = 0.48;
    g.add(cushion2);
    const back = new THREE.Mesh(new THREE.SphereGeometry(0.55, 14, 10), mat(fabric, { roughness: 0.78 }));
    back.scale.set(1.9, 0.55, 0.28);
    back.position.set(0, 0.7, -0.38);
    back.castShadow = true;
    g.add(back);
    const armL = box(0.16, 0.38, 0.92, fabric);
    armL.position.set(-1.12, 0.46, 0);
    g.add(armL);
    const armR = armL.clone();
    armR.position.x = 1.12;
    g.add(armR);
    const pillow = box(0.38, 0.26, 0.14, 0xd7e0d4);
    pillow.position.set(-0.42, 0.62, -0.22);
    g.add(pillow);
    const pillow2 = box(0.38, 0.26, 0.14, 0xf7f1e8);
    pillow2.position.set(0.38, 0.62, -0.22);
    g.add(pillow2);
    return g;
  }

  makeRug(radius, color) {
    const material = mat(color, { roughness: 0.95 });
    material.polygonOffset = true;
    material.polygonOffsetFactor = -2;
    material.polygonOffsetUnits = -2;
    const rug = new THREE.Mesh(new THREE.CircleGeometry(radius, 28), material);
    rug.rotation.x = -Math.PI / 2;
    rug.position.y = 0.03;
    rug.receiveShadow = true;
    return rug;
  }

  dressRoomShell(kind, houseId) {
    const trim = kind === "castle" ? 0xe8c4b0 : 0xf4efe6;
    [[0, -5.78, 12, 0], [-5.78, 0, 0.12, 12], [5.78, 0, 0.12, 12]].forEach((p) => {
      const board = box(p[2] || 0.12, 0.12, p[3] || 0.08, trim);
      board.position.set(p[0], 0.08, p[1]);
      this.room.add(board);
    });
    for (let i = 0; i < 7; i++) {
      const slat = box(0.04, 2.2, 0.07, houseId === "gerd" || houseId === "einar" ? 0xc4a574 : 0xd7b48a);
      slat.position.set(-5.74, 1.65, -2.4 + i * 0.14);
      this.room.add(slat);
    }
    const curtainL = new THREE.Mesh(
      new THREE.PlaneGeometry(0.36, 1.8),
      new THREE.MeshStandardMaterial({ color: 0xf7f3ec, transparent: true, opacity: 0.72, side: THREE.DoubleSide })
    );
    curtainL.position.set(-4.85, 2.0, -5.7);
    this.room.add(curtainL);
    const curtainR = curtainL.clone();
    curtainR.position.x = 4.85;
    this.room.add(curtainR);
    const glow = new THREE.PointLight(0xfff1d2, 0.55, 7);
    glow.position.set(-3.7, 2.1, -5.2);
    this.room.add(glow);
    const print = box(0.62, 0.78, 0.04, 0xf7f1e4);
    print.position.set(1.55, 2.15, -5.74);
    this.room.add(print);
    const printInner = box(0.46, 0.58, 0.02, kind === "castle" ? 0xe27aa3 : 0x7f9a8a);
    printInner.position.set(1.55, 2.15, -5.71);
    this.room.add(printInner);
    if (kind !== "cinema") {
      const pendant2 = this.pendant();
      pendant2.position.set(-2.1, 0.2, -0.4);
      this.room.add(pendant2);
    }
  }

  makeBed() {
    const g = new THREE.Group();
    const frame = box(2.05, 0.22, 2.45, 0xc4a574);
    frame.position.y = 0.18;
    g.add(frame);
    const head = box(2.05, 0.85, 0.1, 0xb08968);
    head.position.set(0, 0.62, -1.18);
    g.add(head);
    const duvet = box(1.9, 0.14, 1.7, 0xf7f4ee);
    duvet.position.set(0, 0.36, 0.2);
    g.add(duvet);
    const pillow = box(0.7, 0.14, 0.38, 0xffffff);
    pillow.position.set(-0.42, 0.46, -0.85);
    g.add(pillow);
    const pillow2 = pillow.clone();
    pillow2.position.x = 0.42;
    g.add(pillow2);
    const stand = box(0.42, 0.42, 0.38, 0xc4a574);
    stand.position.set(1.3, 0.21, -0.9);
    g.add(stand);
    const lamp = this.makeFloorLamp();
    lamp.scale.setScalar(0.45);
    lamp.position.set(1.3, 0.42, -0.9);
    g.add(lamp);
    return g;
  }

  makeKitchen() {
    const g = new THREE.Group();
    const counter = box(2.4, 0.86, 0.72, 0xf7f4ee);
    counter.position.y = 0.43;
    g.add(counter);
    const plinth = box(2.4, 0.08, 0.74, 0xc4a574);
    plinth.position.y = 0.04;
    g.add(plinth);
    for (let i = 0; i < 3; i++) {
      const door = box(0.7, 0.62, 0.04, 0xf3eee6);
      door.position.set(-0.75 + i * 0.75, 0.42, 0.37);
      g.add(door);
      const handle = box(0.16, 0.025, 0.03, 0xb0b7bc);
      handle.position.set(-0.75 + i * 0.75, 0.55, 0.4);
      g.add(handle);
    }
    const top = box(2.46, 0.06, 0.78, 0xe4d2b0);
    top.position.y = 0.9;
    g.add(top);
    const splash = box(2.4, 0.42, 0.04, 0xe7eef1);
    splash.position.set(0, 1.14, -0.34);
    g.add(splash);
    for (let i = 0; i < 8; i++) {
      const tile = box(0.26, 0.16, 0.02, i % 2 ? 0xf7fbfd : 0xdce7ec);
      tile.position.set(-0.95 + (i % 4) * 0.55, 1.05 + Math.floor(i / 4) * 0.18, -0.31);
      g.add(tile);
    }
    const stove = box(0.7, 0.03, 0.52, 0x242a2e);
    stove.position.set(-0.55, 0.95, 0.02);
    g.add(stove);
    [[-0.7, -0.1], [-0.4, -0.1], [-0.7, 0.14], [-0.4, 0.14]].forEach((p) => {
      const burner = cyl(0.08, 0.08, 0.015, 0x111518, 14);
      burner.position.set(p[0], 0.97, p[1]);
      g.add(burner);
    });
    const pan = cyl(0.12, 0.13, 0.05, 0x3d474d, 14);
    pan.position.set(-0.55, 1.01, 0.02);
    g.add(pan);
    const kettle = cyl(0.07, 0.08, 0.12, 0xd5dde2, 12);
    kettle.position.set(-0.28, 1.04, -0.08);
    g.add(kettle);
    const sinkRim = box(0.52, 0.03, 0.4, 0xd5dde2);
    sinkRim.position.set(0.55, 0.9, 0.02);
    g.add(sinkRim);
    const sink = box(0.42, 0.1, 0.3, 0x9aafb8);
    sink.position.set(0.55, 0.84, 0.02);
    g.add(sink);
    const faucet = cyl(0.018, 0.018, 0.2, 0xb0b7bc, 8);
    faucet.position.set(0.55, 1.04, -0.14);
    g.add(faucet);
    const curve = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.016, 8, 16, Math.PI), mat(0xb0b7bc));
    curve.rotation.y = Math.PI / 2;
    curve.rotation.z = Math.PI;
    curve.position.set(0.55, 1.12, -0.06);
    g.add(curve);
    const upper = box(2.2, 0.58, 0.34, 0xf7f4ee);
    upper.position.set(0, 1.95, -0.16);
    g.add(upper);
    const upper2 = box(0.7, 0.58, 0.34, 0xf4efe6);
    upper2.position.set(-0.72, 1.95, -0.16);
    g.add(upper2);
    return g;
  }

  makeDining() {
    const g = new THREE.Group();
    const top = box(1.5, 0.06, 0.9, 0xd2b48c);
    top.position.y = 0.72;
    g.add(top);
    [[-0.6, -0.32], [0.6, -0.32], [-0.6, 0.32], [0.6, 0.32]].forEach((p) => {
      const leg = cyl(0.035, 0.03, 0.7, 0xc4a574, 8);
      leg.position.set(p[0], 0.35, p[1]);
      g.add(leg);
    });
    [[-0.55, 0.72], [0.55, 0.72], [-0.55, -0.72], [0.55, -0.72]].forEach((p) => {
      const seat = box(0.38, 0.06, 0.38, 0xe7dcc8);
      seat.position.set(p[0], 0.42, p[1]);
      g.add(seat);
      const back = box(0.38, 0.38, 0.05, 0xe7dcc8);
      back.position.set(p[0], 0.64, p[1] + (p[1] > 0 ? 0.16 : -0.16));
      g.add(back);
    });
    const plate = cyl(0.12, 0.12, 0.02, 0xf7f4ee, 16);
    plate.position.set(0, 0.77, 0);
    g.add(plate);
    const food = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), mat(0xd4784a));
    food.position.set(0, 0.82, 0);
    g.add(food);
    return g;
  }

  makeFridge() {
    const g = new THREE.Group();
    const body = box(0.72, 1.72, 0.68, 0xd5dde2, { metalness: 0.35, roughness: 0.35 });
    body.position.y = 0.86;
    g.add(body);
    const seam = box(0.02, 1.55, 0.02, 0x9aa7ae);
    seam.position.set(0, 0.86, 0.35);
    g.add(seam);
    const handle = box(0.04, 0.42, 0.04, 0x8d99a0);
    handle.position.set(0.22, 1.12, 0.36);
    g.add(handle);
    const handle2 = box(0.04, 0.32, 0.04, 0x8d99a0);
    handle2.position.set(0.22, 0.48, 0.36);
    g.add(handle2);
    return g;
  }

  makeCoffeeTable() {
    const g = new THREE.Group();
    const top = box(1.35, 0.06, 0.7, 0xd2b48c);
    top.position.y = 0.38;
    g.add(top);
    [[-0.55, -0.26], [0.55, -0.26], [-0.55, 0.26], [0.55, 0.26]].forEach((p) => {
      const leg = cyl(0.03, 0.025, 0.36, 0xc4a574, 8);
      leg.position.set(p[0], 0.18, p[1]);
      g.add(leg);
    });
    const mug = cyl(0.05, 0.045, 0.08, 0xf7f4ee, 12);
    mug.position.set(-0.25, 0.45, 0.05);
    g.add(mug);
    const book = box(0.22, 0.03, 0.16, 0x3a5f9a);
    book.position.set(0.22, 0.43, -0.05);
    g.add(book);
    return g;
  }

  makeFloorLamp() {
    const g = new THREE.Group();
    const pole = cyl(0.04, 0.05, 1.4, 0xc4922a, 8);
    pole.position.y = 0.7;
    g.add(pole);
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.32, 12), mat(0xf3e0b0));
    shade.position.y = 1.5;
    g.add(shade);
    return g;
  }

  makePlant() {
    const g = new THREE.Group();
    const pot = cyl(0.16, 0.2, 0.28, 0x8a5a32, 10);
    pot.position.y = 0.14;
    g.add(pot);
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), mat(0x2f8f5b));
    leaf.position.y = 0.5;
    g.add(leaf);
    return g;
  }

  dressPublicRoom(kind) {
    const rug = this.makeRug(kind === "cinema" ? 1.2 : 1.8, kind === "hospital" ? 0xd5e4ea : kind === "fire" ? 0xc4785a : 0xd8c7a6);
    rug.position.set(0.2, 0.03, 1.6);
    this.room.add(rug);
    [[-4.6, -2.4], [4.5, 2.2], [-4.4, 2.6]].forEach((p) => {
      const plant = this.makePlant();
      plant.position.set(p[0], 0, p[1]);
      this.room.add(plant);
    });
    [[-2.2, 1.2], [2.1, -0.4]].forEach((p) => {
      const lamp = this.pendant ? this.pendant() : this.makeFloorLamp();
      lamp.position.set(p[0], kind === "cinema" ? 0.1 : 0.15, p[1]);
      this.room.add(lamp);
    });
    const art = box(1.1, 0.72, 0.05, 0xf7f1e4);
    art.position.set(-1.6, 2.15, -5.76);
    this.room.add(art);
    const artInner = box(0.86, 0.5, 0.02, kind === "cafe" ? 0xc4785a : kind === "fire" ? 0xc62828 : 0x7f9a8a);
    artInner.position.set(-1.6, 2.15, -5.72);
    this.room.add(artInner);
    if (kind !== "cinema" && kind !== "plot") {
      const shelf = this.makeDecor("shelf");
      shelf.position.set(4.5, 0, -3.6);
      shelf.scale.setScalar(0.85);
      this.room.add(shelf);
    }
    if (kind === "cafe" || kind === "bar" || kind === "bank") {
      const counterGlow = new THREE.PointLight(0xffe2b8, 0.45, 5);
      counterGlow.position.set(0, 2.1, -2.2);
      this.room.add(counterGlow);
    }
    if (kind === "plot") {
      const note = box(1.4, 0.08, 0.7, 0xf4f1ea);
      note.position.set(0, 0.06, 0.4);
      this.room.add(note);
    }
  }

  syncOutdoor(items) {
    this.outdoorItems = items || [];
    (this.outdoorMeshes || []).forEach((mesh) => this.hood.remove(mesh));
    this.outdoorMeshes = [];
    this.pickables = this.pickables.filter((mesh) => !(mesh.userData && mesh.userData.outdoor));
    this.outdoorItems.forEach((item) => {
      const mesh = this.makeDecor(item.kind);
      mesh.position.set(mapX(item.x), item.kind === "rug" || item.kind === "deck" || item.kind === "pooltile" ? 0.03 : 0, mapZ(item.y));
      mesh.rotation.y = item.rot || 0;
      mesh.userData.outdoor = true;
      mesh.userData.pick = { type: "placed", id: item.id, kind: item.kind };
      mesh.traverse((o) => { o.userData.pick = mesh.userData.pick; });
      this.hood.add(mesh);
      this.pickables.push(mesh);
      this.outdoorMeshes.push(mesh);
    });
  }

  makeDecor(kind) {
    if (kind === "sofa") return this.makeSofa(0xc45c6a);
    if (kind === "plant") return this.makePlant();
    if (kind === "lamp") return this.makeFloorLamp();
    if (kind === "rug") return this.makeRug(0.95, 0xe27aa3);
    if (kind === "table") return this.makeCoffeeTable();
    if (kind === "painting") {
      const p = box(0.8, 0.6, 0.05, 0xf7f1e4);
      p.position.y = 1.6;
      return p;
    }
    if (kind === "bed") return this.makeBed();
    if (kind === "dining") return this.makeDining();
    if (kind === "tv") return this.makeTv();
    if (kind === "sofa2") return this.makeSofa(0x3a5f9a);
    if (kind === "canopy") {
      const bed = this.makeBed();
      [[-0.8, -1], [0.8, -1], [-0.8, 1], [0.8, 1]].forEach((p) => {
        const post = cyl(0.03, 0.03, 1.5, 0xf4efe6, 8);
        post.position.set(p[0], 0.85, p[1] * 0.7);
        bed.add(post);
      });
      const top = box(1.8, 0.05, 1.6, 0xf7d0de);
      top.position.y = 1.6;
      bed.add(top);
      return bed;
    }
    if (kind === "piano") {
      const g = new THREE.Group();
      const body = box(1.3, 0.7, 0.5, 0x1c1c1c);
      body.position.y = 0.55;
      g.add(body);
      const keys = box(1.15, 0.04, 0.22, 0xf7f4ee);
      keys.position.set(0, 0.42, 0.28);
      g.add(keys);
      return g;
    }
    if (kind === "easel") return this.makeHobby("easel");
    if (kind === "island" || kind === "counter") {
      const g = new THREE.Group();
      const body = box(kind === "island" ? 1.6 : 1.3, 0.82, 0.7, 0xf4f1ec);
      body.position.y = 0.41;
      g.add(body);
      const top = box(kind === "island" ? 1.7 : 1.4, 0.06, 0.78, 0xf7f7f4);
      top.position.y = 0.86;
      g.add(top);
      return g;
    }
    if (kind === "tub") {
      const g = new THREE.Group();
      const tub = box(1.3, 0.42, 0.7, 0xf7fbfc);
      tub.position.y = 0.24;
      g.add(tub);
      return g;
    }
    if (kind === "wc") {
      const g = new THREE.Group();
      const bowl = cyl(0.22, 0.18, 0.36, 0xf7fbfc, 12);
      bowl.position.y = 0.2;
      g.add(bowl);
      return g;
    }
    if (kind === "chair") {
      const g = new THREE.Group();
      const seat = box(0.38, 0.06, 0.38, 0xc4a574);
      seat.position.y = 0.42;
      g.add(seat);
      const back = box(0.38, 0.4, 0.06, 0x8a5a32);
      back.position.set(0, 0.64, -0.16);
      g.add(back);
      return g;
    }
    if (kind === "wall") {
      const wall = box(1.6, 2.2, 0.12, 0xf4efe6);
      wall.position.y = 1.1;
      const g = new THREE.Group();
      g.add(wall);
      return g;
    }
    if (kind === "hottub") {
      const g = new THREE.Group();
      const tub = cyl(0.7, 0.7, 0.42, 0xd7e6ef, 18);
      tub.position.y = 0.22;
      g.add(tub);
      const water = cyl(0.58, 0.58, 0.06, 0x6eb7d6, 18);
      water.position.y = 0.4;
      g.add(water);
      return g;
    }
    if (kind === "pooltile" || kind === "pond") {
      const g = new THREE.Group();
      const water = box(kind === "pond" ? 1.4 : 1.1, 0.06, kind === "pond" ? 1.1 : 1.1, 0x5aa7c7, { transparent: true, opacity: 0.82 });
      water.position.y = 0.04;
      g.add(water);
      return g;
    }
    if (kind === "pergola") {
      const g = new THREE.Group();
      [[-0.7, -0.5], [0.7, -0.5], [-0.7, 0.5], [0.7, 0.5]].forEach((p) => {
        const post = cyl(0.05, 0.05, 1.8, 0xc4a574, 8);
        post.position.set(p[0], 0.9, p[1]);
        g.add(post);
      });
      const roof = box(1.7, 0.06, 1.3, 0xe7d3b0);
      roof.position.y = 1.82;
      g.add(roof);
      return g;
    }
    if (kind === "deck") {
      const deck = box(1.8, 0.08, 1.4, 0xc4a574);
      deck.position.y = 0.04;
      const g = new THREE.Group();
      g.add(deck);
      return g;
    }
    if (kind === "flowerbed") {
      const g = new THREE.Group();
      const soil = box(1.1, 0.12, 0.5, 0x6b4a32);
      soil.position.y = 0.08;
      g.add(soil);
      [-0.3, 0, 0.3].forEach((x, i) => {
        const bloom = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), mat(i === 1 ? 0xf0d36a : 0xe27aa3));
        bloom.position.set(x, 0.22, 0);
        g.add(bloom);
      });
      return g;
    }
    if (kind === "tree") return this.makeTree(0, 0, 1);
    if (kind === "bbq") {
      const g = new THREE.Group();
      const body = cyl(0.28, 0.32, 0.4, 0x2c333a, 12);
      body.position.y = 0.4;
      g.add(body);
      const grate = cyl(0.26, 0.26, 0.04, 0x8d99a0, 12);
      grate.position.y = 0.62;
      g.add(grate);
      return g;
    }
    if (kind === "shelf") {
      const g = new THREE.Group();
      const body = box(0.9, 1.6, 0.32, 0xf4efe6);
      body.position.y = 0.8;
      g.add(body);
      for (let i = 0; i < 3; i++) {
        const shelf = box(0.82, 0.04, 0.28, 0xc4a574);
        shelf.position.set(0, 0.35 + i * 0.42, 0);
        g.add(shelf);
        const book = box(0.12, 0.22, 0.18, i === 1 ? 0x3a5f9a : 0xc45380);
        book.position.set(-0.2 + i * 0.16, 0.48 + i * 0.42, 0);
        g.add(book);
      }
      return g;
    }
    if (kind === "flowers") {
      const g = new THREE.Group();
      const vase = cyl(0.08, 0.1, 0.22, 0xf4efe6, 8);
      vase.position.y = 0.11;
      g.add(vase);
      const bloom = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), mat(0xe27aa3));
      bloom.position.y = 0.32;
      g.add(bloom);
      return g;
    }
    const teddy = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), mat(0xc4922a));
    teddy.position.y = 0.18;
    return teddy;
  }

  async loadModel(modelId) {
    if (this.modelCache.has(modelId)) return this.modelCache.get(modelId);
    await MeshoptDecoder.ready;
    const pending = this.loader.loadAsync(MODEL_ROOT + modelId + ".glb");
    this.modelCache.set(modelId, pending);
    try {
      return await pending;
    } catch (err) {
      this.modelCache.delete(modelId);
      throw err;
    }
  }

  prepareCharacter(root, tint, look) {
    root.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = true;
      o.receiveShadow = true;
      o.frustumCulled = false;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      const nextMats = mats.map((m) => (m ? m.clone() : m));
      o.material = Array.isArray(o.material) ? nextMats : nextMats[0];
      nextMats.forEach((m) => {
        if (!m) return;
        if (m.map) m.map.colorSpace = THREE.SRGBColorSpace;
        if (m.roughness != null) m.roughness = Math.min(0.72, Math.max(0.38, m.roughness * 0.88));
        if (/Skin_original|m002_body|m002_head/i.test((o.name || "") + " " + (m.name || ""))) {
          m.roughness = 0.48;
          if (m.metalness != null) m.metalness = 0.02;
        }
        const label = (o.name || "") + " " + (m.name || "");
        if (/Hair|opacity/i.test(label)) {
          m.transparent = true;
          m.alphaTest = 0.35;
          m.side = THREE.DoubleSide;
          m.depthWrite = false;
        }
        if (/Outfit_original/i.test(o.name) && tint) {
          m.color = new THREE.Color(0xffffff).lerp(new THREE.Color(tint), 0.5);
        }
        if (look === "tjome") {
          if (/Skin_original|m002_body|m002_head/i.test(label)) {
            m.color = new THREE.Color(0xffe0c2).lerp(new THREE.Color(0xe0a878), 0.28);
          }
          if (/Hair|opacity/i.test(label)) {
            m.color = new THREE.Color(0xc4a06a);
          }
          if (/Outfit_original/i.test(o.name)) {
            m.color = new THREE.Color(0x1e3a5f);
          }
          if (/Shoes/i.test(o.name)) {
            m.color = new THREE.Color(0x6b4226);
          }
        }
      });
      if (look === "tjome" && /Hair/i.test(o.name || "")) {
        o.scale.multiplyScalar(1.06);
      }
    });
    if (look === "tjome") this.addWatch(root);
    if (look === "norge") this.dressNorge(root);
  }

  dressStylish(person, spec) {
    if (!person || !person.root) return;
    if (!spec || typeof spec !== "object") {
      const stray = person.root.getObjectByName("style-outfit");
      if (stray) person.root.remove(stray);
      person.styleKey = "";
      return;
    }
    const key = JSON.stringify(spec || {});
    if (person.styleKey === key && person.root.getObjectByName("style-outfit")) return;
    const old = person.root.getObjectByName("style-outfit");
    if (old) person.root.remove(old);
    person.styleKey = key;
    const s = spec || {};
    const g = new THREE.Group();
    g.name = "style-outfit";
    if (s.glasses) {
      const frame = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.006, 8, 14), mat(0x1c1c1c, { metalness: 0.4, roughness: 0.3 }));
      frame.position.set(-0.04, 1.58, 0.1);
      g.add(frame);
      const frame2 = frame.clone();
      frame2.position.x = 0.04;
      g.add(frame2);
    }
    if (s.hat) {
      const brim = cyl(0.16, 0.16, 0.02, 0x1c1c1c, 16);
      brim.position.y = 1.72;
      g.add(brim);
      const crown = cyl(0.1, 0.11, 0.1, 0x1c1c1c, 14);
      crown.position.y = 1.78;
      g.add(crown);
    }
    if (s.hairColor) {
      person.root.traverse((o) => {
        if (o.isMesh && /Hair/i.test(o.name || "") && o.material && o.material.color) o.material.color.set(s.hairColor);
      });
    }
    if (s.skin) {
      person.root.traverse((o) => {
        if (o.isMesh && /Skin_original|m002_body|m002_head/i.test(o.name || "") && o.material && o.material.color) {
          o.material.color.set(s.skin);
        }
      });
    }
    const cloth = s.outfitColor || s.tint;
    if (cloth) {
      person.root.traverse((o) => {
        if (!o.isMesh || !o.material || !o.material.color) return;
        if (/Outfit_original/i.test(o.name || "")) o.material.color.set(cloth);
        if (/Shoes/i.test(o.name || "")) o.material.color.set(s.sport ? 0xf4f1ea : 0x3a2a22);
      });
    }
    if (s.uniform) {
      const badge = new THREE.Mesh(new THREE.CircleGeometry(0.035, 12), mat(0xf4f1ea, { roughness: 0.4 }));
      badge.position.set(0.08, 1.28, 0.12);
      g.add(badge);
    }
    person.root.add(g);
    this.placeStylish(person);
  }

  placeStylish(person) {
    const outfit = person && person.root && person.root.getObjectByName("style-outfit");
    if (!outfit) return;
    person.root.updateMatrixWorld(true);
    const hips = findBone(person.root, "mixamorig:Hips");
    if (!hips) return;
    const hw = new THREE.Vector3();
    hips.getWorldPosition(hw);
    person.root.worldToLocal(hw);
    outfit.position.set(hw.x, 0, hw.z);
  }

  attachGuitar(person) {
    if (!person || person.root.getObjectByName("designer-guitar")) return;
    const guitar = new THREE.Group();
    guitar.name = "designer-guitar";
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), mat(0xc4783a, { roughness: 0.45 }));
    body.scale.set(1, 1.25, 0.35);
    guitar.add(body);
    const neck = box(0.05, 0.42, 0.04, 0x6b4226);
    neck.position.y = 0.32;
    guitar.add(neck);
    guitar.position.set(0.16, 1.02, 0.22);
    guitar.rotation.z = -0.55;
    person.root.add(guitar);
  }

  tickGuitar(person, t) {
    if (!person) return;
    const guitar = person.root.getObjectByName("designer-guitar");
    if (guitar) guitar.rotation.x = Math.sin(t * 8) * 0.08;
  }

  dressNorge(root) {
    if (!root) return;
    const oldKit = root.getObjectByName("norge-kit");
    if (oldKit) root.remove(oldKit);
    root.traverse((o) => {
      if (!o.isMesh || !o.material) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      mats.forEach((m) => {
        if (!m || !m.color) return;
        if (/Outfit_original/i.test(o.name || "")) m.color = new THREE.Color(0xba0c2f);
        if (/Shoes/i.test(o.name || "")) m.color = new THREE.Color(0x1b2430);
      });
    });
    const stray = root.getObjectByName("norge-kit");
    if (stray) root.remove(stray);
    root.userData.norgeKit = null;
  }

  placeNorgeKit(person) {
    const kit = person && person.root && person.root.userData.norgeKit;
    if (!kit) return;
    person.root.updateMatrixWorld(true);
    const spine = findBone(person.root, "mixamorig:Spine1") || findBone(person.root, "mixamorig:Spine");
    const hips = findBone(person.root, "mixamorig:Hips");
    if (!spine) return;
    const world = new THREE.Vector3();
    spine.getWorldPosition(world);
    person.root.worldToLocal(world);
    kit.position.set(world.x, world.y - 1.12, world.z);
    if (hips) {
      const hw = new THREE.Vector3();
      hips.getWorldPosition(hw);
      person.root.worldToLocal(hw);
      kit.position.y = hw.y - 0.86;
    }
  }

  addWatch(root) {
    const hand = findBone(root, "mixamorig:LeftForeArm") || findBone(root, "mixamorig:LeftHand");
    if (!hand || hand.getObjectByName("tjome-watch")) return;
    const watch = new THREE.Group();
    watch.name = "tjome-watch";
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.008, 8, 16), mat(0x6b4226));
    band.rotation.y = Math.PI / 2;
    watch.add(band);
    const face = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.01, 12), mat(0xd8c7a2, { metalness: 0.6, roughness: 0.25 }));
    face.rotation.z = Math.PI / 2;
    face.position.x = 0.03;
    watch.add(face);
    watch.position.set(0.02, 0.08, 0);
    hand.add(watch);
  }

  async spawnPerson(opts) {
    if (this.people.has(opts.id)) this.removePerson(opts.id);
    const gltf = await this.loadModel(opts.model);
    const root = cloneSkinned(gltf.scene);
    this.prepareCharacter(root, opts.tint, opts.look);
    const shirtHex = this.readShirtHex(root, opts.tint);
    const shirtMat = this.readShirtMaterial(root);
    const mixer = new THREE.AnimationMixer(root);
    const actions = {};
    gltf.animations.forEach((clip) => { actions[clip.name] = mixer.clipAction(clip); });
    const person = { id: opts.id, root, mixer, actions, move: "Idle", shirtHex, shirtMat };
    const scale = opts.scale || { x: 1, y: 1, z: 1 };
    root.scale.set(scale.x || 1, scale.y || 1, scale.z || 1);
    this.scene.add(root);
    this.playMove(person, "Idle", 0);
    mixer.update(0);
    this.people.set(opts.id, person);
    root.userData.pick = { type: opts.id === "arve" ? "arve" : "sim", id: opts.id };
    root.traverse((o) => { o.userData.pick = root.userData.pick; });
    const pad = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.42, 1.7, 10),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
    );
    pad.position.y = 0.85;
    pad.userData.pick = root.userData.pick;
    root.add(pad);
    this.placePerson(opts.id, opts.x, opts.y, opts.zone, 0);
    if (opts.style) this.dressStylish(person, opts.style);
    if (opts.guitar) this.attachGuitar(person);
    return person;
  }

  removePerson(id) {
    const p = this.people.get(id);
    if (!p) return;
    this.scene.remove(p.root);
    this.people.delete(id);
  }

  playMove(person, name, fade = 0.25) {
    if (!person) return;
    const clipName = person.actions[name] ? name : "Idle";
    const next = person.actions[clipName];
    if (!next) return;
    if (person.move === clipName && next.isRunning()) return;
    const prev = person.actions[person.move];
    person.move = clipName;
    next.reset().setEffectiveWeight(1).play();
    if (prev && prev !== next && fade > 0) next.crossFadeFrom(prev, fade, false);
    else if (prev && prev !== next) prev.stop();
  }

  placePerson(id, x, y, zone, facing) {
    const p = this.people.get(id);
    if (!p) return;
    const indoor = zone && zone !== "hood";
    const px = indoor ? (x - 320) * 0.016 : mapX(x);
    const pz = indoor ? (y - 360) * 0.016 : mapZ(y);
    p.root.position.set(px, 0, pz);
    if (facing != null) p.root.rotation.y = facing;
    p.root.visible = !this.playerZone || zone === this.playerZone || (id === "arve" && this.playerZone === "bank");
  }

  setZone(zone, kind, items) {
    this.playerZone = zone;
    const indoor = zone && zone !== "hood";
    this.mode = indoor ? "room" : "hood";
    this.hood.visible = !indoor;
    this.room.visible = indoor;
    this.scene.fog = indoor ? null : new THREE.Fog(0xe7dcc8, 42, 118);
    this.scene.background = indoor ? new THREE.Color(kind === "cinema" ? 0x161018 : 0xf3efe6) : this.sky;
    if (indoor) this.buildInterior(kind, items, zone);
    else {
      this.ground = this.hood.children[0];
      this.syncOutdoor(this.outdoorItems || []);
    }
    this.snapCam = true;
  }

  addHitPad(group, w, h, d) {
    const pad = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
    );
    pad.position.y = h / 2;
    pad.userData.pick = group.userData.pick;
    group.add(pad);
  }

  clearHighlight() {
    (this.highlightSaved || []).forEach((entry) => {
      if (entry.mesh) entry.mesh.material = entry.material;
    });
    this.highlightSaved = [];
    this.highlightMesh = null;
    this.highlightUntil = 0;
  }

  highlight(pick) {
    this.clearHighlight();
    if (!pick || pick.type === "sim" || pick.type === "arve" || pick.type === "baby" || pick.type === "toddler" || pick.type === "dog" || pick.type === "sheep") return;
    const found = this.pickables.find((mesh) => mesh.userData && mesh.userData.pick && mesh.userData.pick.type === pick.type && (mesh.userData.pick.id === pick.id || mesh.userData.pick.house === pick.house));
    if (!found) return;
    let node = found;
    while (node) {
      if (node.userData && node.userData.pick && (node.userData.pick.type === "sim" || node.userData.pick.type === "arve" || node.userData.pick.type === "baby" || node.userData.pick.type === "toddler" || node.userData.pick.type === "dog" || node.userData.pick.type === "sheep")) return;
      node = node.parent;
    }
    this.highlightSaved = [];
    found.traverse((o) => {
      if (!o.isMesh || !o.material || o.material.transparent) return;
      this.highlightSaved.push({ mesh: o, material: o.material });
      const next = o.material.clone();
      if (next.emissive) {
        next.emissive = new THREE.Color(0xf0d36a);
        next.emissiveIntensity = 0.18;
      }
      o.material = next;
    });
    this.highlightMesh = found;
    this.highlightUntil = performance.now() + 700;
  }

  projectPerson(id, x, y, zone) {
    const person = this.people.get(id);
    if (person) {
      const head = findBone(person.root, "mixamorig:Head") || findBone(person.root, "mixamorig:Neck");
      const v = new THREE.Vector3();
      if (head) head.getWorldPosition(v);
      else person.root.getWorldPosition(v);
      v.y += head ? 0.22 : 1.72;
      v.project(this.camera);
      const rect = this.canvas.getBoundingClientRect();
      return {
        x: (v.x * 0.5 + 0.5) * rect.width,
        y: (-v.y * 0.5 + 0.5) * rect.height
      };
    }
    return this.project(x, y, zone);
  }

  hitPick(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    this.pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const roots = this.pickables.concat(Array.from(this.people.values()).map((p) => p.root));
    if (this.pet) roots.push(this.pet.root);
    if (this.nursery) roots.push(this.nursery);
    if (this.toddler) roots.push(this.toddler.root);
    const hits = this.raycaster.intersectObjects(roots, true);
    for (let i = 0; i < hits.length; i++) {
      let o = hits[i].object;
      while (o) {
        if (o.userData && o.userData.pick) return o.userData.pick;
        o = o.parent;
      }
    }
    return null;
  }

  hitGround(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    this.pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObject(this.ground, false);
    if (!hits.length) return null;
    const p = hits[0].point;
    if (this.mode === "room") {
      return { x: p.x / 0.016 + 320, y: p.z / 0.016 + 360 };
    }
    return { x: unmapX(p.x), y: unmapY(p.z) };
  }

  project(x, y, zone) {
    return this.projectAt(x, y, zone, 1.85);
  }

  projectAt(x, y, zone, height) {
    const indoor = zone && zone !== "hood";
    const v = new THREE.Vector3(
      indoor ? (x - 320) * 0.016 : mapX(x),
      height == null ? 1.85 : height,
      indoor ? (y - 360) * 0.016 : mapZ(y)
    );
    v.project(this.camera);
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: (v.x * 0.5 + 0.5) * rect.width,
      y: (-v.y * 0.5 + 0.5) * rect.height
    };
  }

  startCinematic(x, y, zone, ms) {
    this.cineX = x;
    this.cineY = y;
    this.cineZone = zone;
    this.cineUntil = performance.now() + (ms || 4200);
    this.userCam = false;
  }

  follow(x, y, zone) {
    const indoor = zone && zone !== "hood";
    const px = indoor ? (x - 320) * 0.016 : mapX(x);
    const pz = indoor ? (y - 360) * 0.016 : mapZ(y);
    const tx = indoor ? THREE.MathUtils.clamp(px * 0.55 + 0.35, -2.2, 2.2) : px;
    const tz = indoor ? THREE.MathUtils.clamp(pz * 0.55 - 0.15, -2.4, 2.6) : pz;
    const dist = indoor ? (zone === "bank" ? 12.4 : 15.2) : 18.6;
    const height = indoor ? (zone === "bank" ? 10.2 : 12.4) : 13.4;
    const cine = this.cineUntil && this.cineUntil > performance.now();
    const holdCam = !cine && (this.userCam || (this.userCamUntil && this.userCamUntil > performance.now()));
    if (cine) {
      const cinematicIndoor = this.cineZone && this.cineZone !== "hood";
      const cx = cinematicIndoor ? (this.cineX - 320) * 0.016 : mapX(this.cineX);
      const cz = cinematicIndoor ? (this.cineY - 360) * 0.016 : mapZ(this.cineY);
      this.controls.target.lerp(new THREE.Vector3(cx, 1.25, cz), 0.12);
      const close = new THREE.Vector3(cx + 1.15, 1.7, cz + 1.85);
      this.camera.position.lerp(close, 0.1);
      this.controls.update();
      return;
    }
    const nextTarget = new THREE.Vector3(tx, indoor ? 1.05 : 0.92, tz);
    if (!holdCam && this.controls.target.distanceTo(nextTarget) > 2.4) this.snapCam = true;
    if (!holdCam) this.controls.target.lerp(nextTarget, this.snapCam ? 1 : 0.16);
    if (!holdCam) {
      const desired = new THREE.Vector3(tx + dist * 0.58, height, tz + dist * 0.74);
      this.camera.position.lerp(desired, this.snapCam ? 1 : 0.14);
      this.snapCam = false;
    }
    this.controls.minDistance = indoor ? 7 : 8;
    this.controls.maxDistance = indoor ? 20 : 48;
    this.controls.minPolarAngle = THREE.MathUtils.degToRad(25);
    this.controls.maxPolarAngle = THREE.MathUtils.degToRad(65);
    this.controls.update();
    if (!indoor) {
      this.controls.target.x = THREE.MathUtils.clamp(this.controls.target.x, mapX(40), mapX(1960));
      this.controls.target.z = THREE.MathUtils.clamp(this.controls.target.z, mapZ(40), mapZ(1520));
    }
    const polar = this.controls.getPolarAngle();
    if (polar < this.controls.minPolarAngle || polar > this.controls.maxPolarAngle) {
      const clamped = Math.min(this.controls.maxPolarAngle, Math.max(this.controls.minPolarAngle, polar));
      const offset = this.camera.position.clone().sub(this.controls.target);
      const radius = offset.length() || 1;
      const theta = Math.atan2(offset.x, offset.z);
      this.camera.position.set(
        this.controls.target.x + radius * Math.sin(clamped) * Math.sin(theta),
        this.controls.target.y + radius * Math.cos(clamped),
        this.controls.target.z + radius * Math.sin(clamped) * Math.cos(theta)
      );
      this.camera.lookAt(this.controls.target);
    }
    const self = this.people.get(this.selfId);
    if (self) {
      this.plumbob.visible = true;
      this.plumbob.position.set(self.root.position.x, 2.28 * (self.root.scale.y || 1) + Math.sin(performance.now() / 280) * 0.06, self.root.position.z);
      this.plumbob.rotation.y += 0.03;
    } else {
      this.plumbob.visible = false;
    }
  }

  updatePeople(list, dt) {
    const seen = new Set();
    list.forEach((p) => {
      seen.add(p.id);
      const person = this.people.get(p.id);
      if (!person) return;
      if (p.scale) person.root.scale.set(p.scale.x || 1, p.scale.y || 1, p.scale.z || 1);
      const prev = person.root.position.clone();
      this.placePerson(p.id, p.x, p.y, p.zone || this.playerZone, null);
      const dx = person.root.position.x - prev.x;
      const dz = person.root.position.z - prev.z;
      const moving = Math.hypot(dx, dz) > 0.01;
      if (moving) person.root.rotation.y = Math.atan2(dx, dz);
      else if (p.face != null) person.root.rotation.y = p.face;
      const acting = p.action && p.actionUntil && p.actionUntil > performance.now();
      this.playMove(person, moving ? "Walk" : (acting ? p.action : "Idle"));
      person.mixer.update(dt);
      person.yogaPhase = p.yogaPhase || "lotus";
      this.applyPose(person, moving ? null : p.pose, p.poseSide || 0);
      this.setBelly(person, p.preg || 0);
      this.setWedding(person, p.wedding || null);
      this.placeHeldRing(person, !!p.wedding);
      if (p.outfit) this.dressStylish(person, p.outfit);
      else this.dressStylish(person, null);
      if (p.guitar) {
        this.attachGuitar(person);
        this.tickGuitar(person, performance.now() / 1000);
      }
      this.placeNorgeKit(person);
      this.holdCafe(person, p.held || null);
      if (p.driving) person.root.visible = false;
      if (p.pose === "lie" && !moving) {
        person.root.position.y = 0.48;
        person.root.rotation.x = -Math.PI / 2;
      } else if (p.pose === "yoga" && !moving) person.root.position.y = (p.yogaPhase === "tree" ? 0 : -0.08);
      else if (p.pose === "sit" && !moving) person.root.position.y = this.playerZone === "kino" ? 0.18 : 0;
      else if (p.pose === "dance" && !moving) person.root.position.y = Math.abs(Math.sin(performance.now() / 140)) * 0.08;
      else person.root.position.y = 0;
    });
    Array.from(this.people.keys()).forEach((id) => {
      if (id !== "arve" && !seen.has(id)) this.removePerson(id);
    });
  }

  dogEye(x, y, z) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), mat(0x1a1410, { roughness: 0.25 }));
    eye.position.set(x, y, z);
    const shine = new THREE.Mesh(new THREE.SphereGeometry(0.01, 8, 6), mat(0xffffff, { roughness: 0.15 }));
    shine.position.set(0.01, 0.01, 0.016);
    eye.add(shine);
    return eye;
  }

  makeDog() {
    const g = new THREE.Group();
    const fur = 0xc48a4a;
    const dark = 0x8a5a32;
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), mat(fur, { roughness: 0.62 }));
    body.scale.set(1.45, 0.95, 0.9);
    body.position.set(0, 0.3, 0);
    g.add(body);
    const chest = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 10), mat(0xe8c9a0, { roughness: 0.6 }));
    chest.position.set(0.16, 0.28, 0);
    g.add(chest);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 12), mat(fur, { roughness: 0.58 }));
    head.position.set(0.3, 0.42, 0);
    g.add(head);
    const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 10), mat(0xe8c9a0, { roughness: 0.55 }));
    muzzle.scale.set(1.15, 0.8, 0.9);
    muzzle.position.set(0.42, 0.36, 0);
    g.add(muzzle);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), mat(0x2a211c, { roughness: 0.35 }));
    nose.position.set(0.49, 0.37, 0);
    g.add(nose);
    g.add(this.dogEye(0.38, 0.46, 0.07));
    g.add(this.dogEye(0.38, 0.46, -0.07));
    [[-0.08, 0.55, 0.1, 0.5], [0.08, 0.55, -0.1, -0.5]].forEach((p) => {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), mat(dark, { roughness: 0.7 }));
      ear.scale.set(0.55, 1.15, 0.45);
      ear.position.set(0.26 + p[0], p[1], p[2]);
      ear.rotation.z = p[3];
      g.add(ear);
    });
    const tail = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), mat(fur, { roughness: 0.6 }));
    tail.scale.set(2.4, 0.7, 0.7);
    tail.position.set(-0.34, 0.4, 0);
    g.add(tail);
    [[-0.12, 0.08], [0.14, 0.08], [-0.12, -0.08], [0.14, -0.08]].forEach((p) => {
      const leg = cyl(0.038, 0.032, 0.22, dark, 10);
      leg.position.set(p[0], 0.11, p[1]);
      g.add(leg);
    });
    g.userData.tail = tail;
    return g;
  }

  spawnPet(opts) {
    if (this.pet) this.scene.remove(this.pet.root);
    const root = this.makeDog();
    root.userData.pick = { type: "dog", id: opts.id || "ludo" };
    root.traverse((o) => { o.userData.pick = root.userData.pick; });
    this.scene.add(root);
    this.pet = { id: opts.id || "ludo", root, bounce: 0 };
    this.placePet(opts.x, opts.y, opts.zone);
    return this.pet;
  }

  placePet(x, y, zone) {
    if (!this.pet) return;
    const indoor = zone && zone !== "hood";
    const px = indoor ? (x - 320) * 0.016 : mapX(x);
    const pz = indoor ? (y - 360) * 0.016 : mapZ(y);
    this.pet.root.position.set(px, 0, pz);
    this.pet.root.visible = !this.playerZone || zone === this.playerZone;
  }

  updatePet(pet, dt) {
    if (!this.pet || !pet) return;
    const prev = this.pet.root.position.clone();
    this.placePet(pet.x, pet.y, pet.zone);
    const dx = this.pet.root.position.x - prev.x;
    const dz = this.pet.root.position.z - prev.z;
    if (Math.hypot(dx, dz) > 0.005) this.pet.root.rotation.y = Math.atan2(dx, dz);
    const t = performance.now() / 1000;
    if (this.pet.root.userData.tail) this.pet.root.userData.tail.rotation.y = Math.sin(t * 10) * 0.7;
    if (pet.bounceUntil && pet.bounceUntil > performance.now()) {
      this.pet.root.position.y = Math.abs(Math.sin(t * 12)) * 0.18;
    }
  }

  setGhost(kind, x, y, rot) {
    this.clearGhost();
    if (!kind) return;
    const mesh = this.makeDecor(kind);
    mesh.traverse((o) => {
      if (!o.isMesh || !o.material) return;
      o.material = o.material.clone();
      o.material.transparent = true;
      o.material.opacity = 0.5;
      o.material.depthWrite = false;
    });
    const indoor = this.mode === "room";
    mesh.position.set(indoor ? (x - 320) * 0.016 : mapX(x), kind === "rug" || kind === "deck" || kind === "pooltile" ? 0.035 : 0.01, indoor ? (y - 360) * 0.016 : mapZ(y));
    mesh.rotation.y = rot || 0;
    (indoor ? this.room : this.hood).add(mesh);
    this.ghost = mesh;
  }

  clearGhost() {
    if (!this.ghost) return;
    if (this.ghost.parent) this.ghost.parent.remove(this.ghost);
    this.ghost = null;
  }

  makeStroller(baby) {
    const g = new THREE.Group();
    const frame = 0x3f4a52;
    const look = baby.look || {};
    const cloth = look.outfitColor ? new THREE.Color(look.outfitColor).getHex() : (baby.gender === "girl" ? 0xf4c6d4 : 0xc9dced);
    const skin = look.skin ? new THREE.Color(look.skin).getHex() : 0xf3d2b3;
    const chassis = box(0.95, 0.07, 0.52, frame);
    chassis.position.y = 0.34;
    g.add(chassis);
    [[-0.36, -0.26], [0.36, -0.26], [-0.36, 0.26], [0.36, 0.26]].forEach((p) => {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.06, 16), mat(0x2b3136));
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(p[0], 0.14, p[1]);
      g.add(wheel);
    });
    const bassinet = box(0.78, 0.28, 0.5, cloth);
    bassinet.position.set(0.04, 0.56, 0);
    g.add(bassinet);
    const hood = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat(cloth));
    hood.rotation.x = Math.PI;
    hood.position.set(-0.18, 0.72, 0);
    g.add(hood);
    const blanket = box(0.42, 0.06, 0.38, 0xf7f1e4);
    blanket.position.set(0.16, 0.7, 0);
    g.add(blanket);
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), mat(0xf6efe6));
    body.scale.set(1.25, 0.72, 0.85);
    body.position.set(0.14, 0.72, 0);
    g.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 12), mat(skin));
    head.position.set(0.28, 0.82, 0);
    g.add(head);
    if (look.hairColor) {
      const hair = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), mat(new THREE.Color(look.hairColor).getHex()));
      hair.position.set(0.26, 0.9, 0);
      g.add(hair);
    }
    if (look.glasses) {
      const glass = new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.005, 6, 10), mat(0x1c1c1c));
      glass.position.set(0.36, 0.84, 0.03);
      g.add(glass);
    }
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 8), mat(0xe7a090));
    cheek.position.set(0.34, 0.8, 0.05);
    g.add(cheek);
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.022, 8, 18, Math.PI), mat(frame));
    handle.rotation.y = Math.PI / 2;
    handle.position.set(-0.5, 0.78, 0);
    g.add(handle);
    const grip = cyl(0.022, 0.022, 0.42, 0xc4a574, 8);
    grip.rotation.x = Math.PI / 2;
    grip.position.set(-0.5, 0.98, 0);
    g.add(grip);
    g.scale.setScalar(1.15);
    return g;
  }

  setNursery(baby) {
    if (!baby || (baby.stage && baby.stage !== "baby")) {
      if (this.nursery) {
        this.scene.remove(this.nursery);
        this.pickables = this.pickables.filter((mesh) => mesh !== this.nursery);
        this.nursery = null;
      }
      return;
    }
    const lookKey = baby.id + ":" + JSON.stringify(baby.look || {});
    if (!this.nursery || this.nursery.userData.lookKey !== lookKey) {
      if (this.nursery) {
        this.scene.remove(this.nursery);
        this.pickables = this.pickables.filter((mesh) => mesh !== this.nursery);
      }
      const g = this.makeStroller(baby);
      g.userData.babyId = baby.id;
      g.userData.lookKey = lookKey;
      g.userData.pick = { type: "baby", id: baby.id };
      g.traverse((o) => { o.userData.pick = g.userData.pick; });
      this.scene.add(g);
      this.pickables.push(g);
      this.nursery = g;
    }
    const indoor = baby.zone && baby.zone !== "hood";
    const px = indoor ? (baby.x - 320) * 0.016 : mapX(baby.x);
    const pz = indoor ? (baby.y - 360) * 0.016 : mapZ(baby.y);
    this.nursery.position.set(px, 0, pz);
    this.nursery.visible = true;
    if (this.rockStroller && this.rockStroller > performance.now()) {
      this.nursery.rotation.z = Math.sin(performance.now() / 140) * 0.08;
    } else {
      this.nursery.rotation.z = 0;
    }
  }

  spawnToddler(baby) {
    if (this.toddler) this.scene.remove(this.toddler.root);
    if (!baby) {
      this.toddler = null;
      return;
    }
    const g = new THREE.Group();
    const look = baby.look || {};
    const cloth = look.outfitColor ? new THREE.Color(look.outfitColor).getHex() : (baby.gender === "girl" ? 0xe27aa3 : 0x3a5f9a);
    const skin = look.skin ? new THREE.Color(look.skin).getHex() : 0xf3d2b3;
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), mat(cloth));
    body.scale.set(0.9, 1.15, 0.75);
    body.position.y = 0.38;
    g.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), mat(skin));
    head.position.y = 0.64;
    g.add(head);
    if (look.hairColor) {
      const hair = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), mat(new THREE.Color(look.hairColor).getHex()));
      hair.position.y = 0.74;
      g.add(hair);
    }
    if (look.glasses) {
      const glass = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.006, 6, 10), mat(0x1c1c1c));
      glass.position.set(0.04, 0.66, 0.1);
      g.add(glass);
    }
    [[-0.07, 0.16], [0.07, 0.16]].forEach((p) => {
      const leg = cyl(0.035, 0.03, 0.22, cloth, 8);
      leg.position.set(p[0], p[1], 0);
      g.add(leg);
    });
    g.userData.pick = { type: "toddler", id: baby.id };
    g.traverse((o) => { o.userData.pick = g.userData.pick; });
    this.scene.add(g);
    this.toddler = { id: baby.id, root: g };
    this.placeToddler(baby);
  }

  placeToddler(baby) {
    if (!this.toddler || !baby) return;
    const indoor = baby.zone && baby.zone !== "hood";
    const px = indoor ? (baby.x - 320) * 0.016 : mapX(baby.x);
    const pz = indoor ? (baby.y - 360) * 0.016 : mapZ(baby.y);
    this.toddler.root.position.set(px, 0, pz);
    this.toddler.root.visible = !this.playerZone || baby.zone === this.playerZone;
  }

  readShirtMaterial(root) {
    let found = null;
    root.traverse((o) => {
      if (!o.isMesh || !o.material || found) return;
      if (/Outfit_original/i.test(o.name || "")) found = Array.isArray(o.material) ? o.material[0] : o.material;
    });
    return found;
  }

  readShirtHex(root, tint) {
    return this.visualShirtHex(root, tint);
  }

  readShirtMesh(root) {
    let found = null;
    root.traverse((o) => {
      if (!found && o.isMesh && /Outfit_original/i.test(o.name || "")) found = o;
    });
    return found;
  }

  visualShirtHex(root, tint) {
    const shirt = this.readShirtMaterial(root);
    const mesh = this.readShirtMesh(root);
    const tintColor = new THREE.Color(shirt && shirt.color ? shirt.color.getHex() : (tint ? new THREE.Color(tint).getHex() : 0xcfc6b8));
    const image = shirt && shirt.map && shirt.map.image;
    const uv = mesh && mesh.geometry && mesh.geometry.attributes && mesh.geometry.attributes.uv;
    const pos = mesh && mesh.geometry && mesh.geometry.attributes && mesh.geometry.attributes.position;
    if (!(image && image.width && image.height && uv && pos)) return null;
    try {
      mesh.geometry.computeBoundingBox();
      const box3 = mesh.geometry.boundingBox;
      const minY = box3 ? box3.min.y : 0;
      const maxY = box3 ? box3.max.y : 1;
      const span = Math.max(0.001, maxY - minY);
      const canvas = document.createElement("canvas");
      canvas.width = image.width;
      canvas.height = image.height;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      ctx.drawImage(image, 0, 0);
      let r = 0, g = 0, b = 0, n = 0;
      const step = Math.max(1, Math.floor(uv.count / 120));
      for (let i = 0; i < uv.count; i += step) {
        const yNorm = (pos.getY(i) - minY) / span;
        if (yNorm < 0.42 || yNorm > 0.78) continue;
        const u = uv.getX(i);
        const v = uv.getY(i);
        const x = Math.max(0, Math.min(image.width - 1, Math.floor(u * image.width)));
        const y = Math.max(0, Math.min(image.height - 1, Math.floor((1 - v) * image.height)));
        const px = ctx.getImageData(x, y, 1, 1).data;
        if (px[3] < 40) continue;
        const lum = (px[0] * 0.3 + px[1] * 0.5 + px[2] * 0.2) / 255;
        const sat = (Math.max(px[0], px[1], px[2]) - Math.min(px[0], px[1], px[2])) / 255;
        if (lum < 0.1 || (lum > 0.9 && sat < 0.08)) continue;
        r += px[0];
        g += px[1];
        b += px[2];
        n += 1;
      }
      if (!n) return null;
      const sampled = new THREE.Color((r / n) / 255, (g / n) / 255, (b / n) / 255);
      sampled.multiply(tintColor);
      return sampled.getHex();
    } catch (err) {
      return null;
    }
  }

  shirtColor(person) {
    if (person.visualShirtHex != null && person.shirtSampleReady) return person.visualShirtHex;
    const sampled = this.visualShirtHex(person.root, person.shirtHex);
    if (sampled != null) {
      person.visualShirtHex = sampled;
      person.shirtSampleReady = true;
      return sampled;
    }
    if (person.shirtHex != null) return person.shirtHex;
    return 0x6f8f62;
  }

  applyBellyMaterial(person, shirtHex) {
    const material = person.belly.material;
    material.map = null;
    material.roughness = 0.75;
    material.metalness = 0;
    material.side = THREE.FrontSide;
    material.color.setHex(shirtHex);
    if (material.emissive) {
      material.emissive.setHex(shirtHex);
      material.emissiveIntensity = 0.04;
    }
    material.needsUpdate = true;
  }

  bellyForward(person) {
    const left = findBone(person.root, "mixamorig:LeftArm") || findBone(person.root, "mixamorig:LeftShoulder");
    const right = findBone(person.root, "mixamorig:RightArm") || findBone(person.root, "mixamorig:RightShoulder");
    const head = findBone(person.root, "mixamorig:Head") || findBone(person.root, "mixamorig:Neck");
    const hips = findBone(person.root, "mixamorig:Hips");
    const forward = new THREE.Vector3(0, 0, 1);
    if (left && right && head && hips) {
      const l = new THREE.Vector3();
      const r = new THREE.Vector3();
      const h = new THREE.Vector3();
      const p = new THREE.Vector3();
      left.getWorldPosition(l);
      right.getWorldPosition(r);
      head.getWorldPosition(h);
      hips.getWorldPosition(p);
      const across = r.sub(l);
      const up = h.sub(p);
      forward.crossVectors(across, up);
      if (forward.lengthSq() < 0.0001) forward.set(0, 0, 1);
      else forward.normalize();
      const rootForward = new THREE.Vector3(0, 0, 1).applyQuaternion(person.root.getWorldQuaternion(new THREE.Quaternion()));
      if (forward.dot(rootForward) < 0) forward.negate();
    } else {
      forward.applyQuaternion(person.root.getWorldQuaternion(new THREE.Quaternion()));
    }
    forward.y = 0;
    if (forward.lengthSq() < 0.0001) forward.set(0, 0, 1);
    return forward.normalize();
  }

  setBelly(person, trimester) {
    if (!person) return;
    const shirtHex = this.shirtColor(person);
    if (!person.belly) {
      const belly = new THREE.Mesh(
        new THREE.SphereGeometry(0.13, 24, 18),
        new THREE.MeshStandardMaterial({
          color: shirtHex,
          roughness: 0.75,
          metalness: 0,
          emissive: shirtHex,
          emissiveIntensity: 0.04
        })
      );
      belly.castShadow = false;
      belly.receiveShadow = true;
      belly.name = "gravidmage";
      belly.frustumCulled = false;
      person.root.add(belly);
      person.belly = belly;
    }
    if (person.belly.parent !== person.root) person.root.add(person.belly);
    if (person.belly.material) this.applyBellyMaterial(person, shirtHex);
    const t = Math.max(0, Math.min(3, trimester || 0));
    person.belly.visible = t > 0 && !person.weddingKind;
    const grow = t === 1 ? 1.02 : t === 2 ? 1.34 : 1.66;
    person.belly.scale.set(Math.abs(grow * 1.02), Math.abs(grow * 0.86), Math.abs(grow * 1.08));
    person.root.updateMatrixWorld(true);
    const spine = findBone(person.root, "mixamorig:Spine") || findBone(person.root, "mixamorig:Spine1");
    const spine1 = findBone(person.root, "mixamorig:Spine1") || spine;
    const stomach = new THREE.Vector3();
    if (spine && spine1) {
      const a = new THREE.Vector3();
      const b = new THREE.Vector3();
      spine.getWorldPosition(a);
      spine1.getWorldPosition(b);
      stomach.copy(a).lerp(b, 0.48);
    } else {
      stomach.set(0, 1.06, 0);
      person.root.localToWorld(stomach);
    }
    stomach.addScaledVector(this.bellyForward(person), 0.035 + t * 0.012);
    person.root.worldToLocal(stomach);
    person.belly.position.copy(stomach);
    person.belly.quaternion.identity();
    person.belly.updateMatrixWorld(true);
  }

  makeWeddingOutfit(kind) {
    const g = new THREE.Group();
    g.name = "wedding-outfit";
    if (kind === "dress") {
      const veil = new THREE.Mesh(
        new THREE.ConeGeometry(0.16, 0.42, 14, 1, true),
        new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.38, roughness: 0.22, side: THREE.DoubleSide, depthWrite: false })
      );
      veil.position.set(0, 1.62, -0.06);
      g.add(veil);
      const flower = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), mat(0xf4c6d4));
      flower.position.set(0.08, 1.72, 0.02);
      g.add(flower);
      const bouquet = this.makeBouquet();
      bouquet.position.set(-0.2, 0.86, 0.16);
      bouquet.scale.setScalar(0.92);
      g.add(bouquet);
    }
    return g;
  }

  makeGoldRing(radius) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(radius || 0.04, (radius || 0.04) * 0.28, 10, 22),
      new THREE.MeshStandardMaterial({
        color: 0xf0d36a,
        metalness: 0.88,
        roughness: 0.18,
        emissive: 0xc9a227,
        emissiveIntensity: 0.45
      })
    );
    ring.name = "wedding-ring";
    ring.castShadow = true;
    const spark = new THREE.Mesh(
      new THREE.SphereGeometry((radius || 0.04) * 0.35, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0xfff6d2, emissive: 0xffe08a, emissiveIntensity: 0.9, roughness: 0.2 })
    );
    spark.position.set(0, radius || 0.04, 0);
    ring.add(spark);
    return ring;
  }

  makeBouquet() {
    const g = new THREE.Group();
    g.name = "bridal-bouquet";
    const wrap = cyl(0.035, 0.05, 0.22, 0xf7f1e4, 10);
    wrap.position.y = 0.08;
    g.add(wrap);
    const colors = [0xf4c6d4, 0xfff6f0, 0xe27aa3, 0xf7e7a8, 0xffffff];
    for (let i = 0; i < 9; i++) {
      const bloom = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), mat(colors[i % colors.length], { roughness: 0.55 }));
      const a = (i / 9) * Math.PI * 2;
      bloom.position.set(Math.cos(a) * 0.07, 0.22 + (i % 3) * 0.03, Math.sin(a) * 0.07);
      g.add(bloom);
    }
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), mat(0x4f8a45));
    leaf.position.set(0.08, 0.16, 0.02);
    g.add(leaf);
    g.position.set(-0.28, 0.82, 0.24);
    g.rotation.z = 0.35;
    g.scale.setScalar(1.35);
    return g;
  }

  clearWeddingClothes(person) {
    (person.weddingClothes || []).forEach((entry) => {
      if (!entry.mesh) return;
      entry.mesh.material = entry.material;
      if (entry.visible != null) entry.mesh.visible = entry.visible;
    });
    person.weddingClothes = null;
  }

  dressWeddingClothes(person, kind) {
    if (person.weddingClothes) return;
    person.weddingClothes = [];
    person.root.traverse((o) => {
      if (!o.isMesh || !o.material || o === person.belly) return;
      if (person.wedding && (o === person.wedding || o.parent === person.wedding || (o.parent && o.parent.parent === person.wedding))) return;
      const label = (o.name || "") + " " + ((o.material && o.material.name) || "");
      if (!/Outfit|Shirt|Top|Dress|Cloth|Bottom|Pants|Shoe|Suit/i.test(label)) return;
      if (/Outfit_original|Shoes/i.test(o.name || "")) {
        person.weddingClothes.push({ mesh: o, material: o.material, visible: o.visible });
        if (o.material && o.material.color) o.material.color.setHex(kind === "dress" ? 0xfffaf4 : 0x171a1f);
        return;
      }
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      person.weddingClothes.push({ mesh: o, material: o.material, visible: o.visible });
      const next = mats.map((m) => {
        const copy = m.clone();
        if (copy.color) copy.color.setHex(kind === "dress" ? 0xfffaf4 : 0x171a1f);
        if (copy.emissive) copy.emissive.setHex(0x000000);
        return copy;
      });
      o.material = Array.isArray(o.material) ? next : next[0];
    });
  }

  setWedding(person, kind) {
    if (!person) return;
    if (!kind) {
      if (person.wedding) {
        person.root.remove(person.wedding);
        person.wedding = null;
      }
      person.weddingKind = null;
      this.clearWeddingClothes(person);
      return;
    }
    if (person.weddingKind !== kind) {
      if (person.wedding) person.root.remove(person.wedding);
      this.clearWeddingClothes(person);
      person.wedding = this.makeWeddingOutfit(kind);
      person.weddingKind = kind;
      person.root.add(person.wedding);
      this.dressWeddingClothes(person, kind);
    }
    if (person.wedding) {
      person.root.updateMatrixWorld(true);
      const hips = findBone(person.root, "mixamorig:Hips");
      const head = findBone(person.root, "mixamorig:Head");
      if (hips) {
        const hw = new THREE.Vector3();
        hips.getWorldPosition(hw);
        person.root.worldToLocal(hw);
        person.wedding.position.set(hw.x, 0, hw.z);
      } else {
        person.wedding.position.set(0, 0, 0);
      }
      person.wedding.rotation.set(0, 0, 0);
      const veil = person.wedding.children.find((child) => child.geometry && child.geometry.type === "ConeGeometry" && child.material && child.material.transparent);
      if (veil && head) {
        const hh = new THREE.Vector3();
        head.getWorldPosition(hh);
        person.wedding.worldToLocal(hh);
        veil.position.set(hh.x, hh.y + 0.08, hh.z - 0.04);
      }
    }
  }

  showCeremonyRing(x, y, zone, on) {
    if (!on) {
      if (this.ceremonyRing) {
        this.scene.remove(this.ceremonyRing);
        this.ceremonyRing = null;
      }
      return;
    }
    if (!this.ceremonyRing) {
      this.ceremonyRing = this.makeGoldRing(0.085);
      this.scene.add(this.ceremonyRing);
    }
    const indoor = zone && zone !== "hood";
    const px = indoor ? (x - 320) * 0.016 : mapX(x);
    const pz = indoor ? (y - 360) * 0.016 : mapZ(y);
    this.ceremonyRing.position.set(px, 1.95 + Math.sin(performance.now() / 280) * 0.04, pz);
    this.ceremonyRing.rotation.y += 0.04;
    this.ceremonyRing.rotation.x = Math.PI / 2.3;
    this.ceremonyRing.visible = true;
    this.ceremonyRing.scale.setScalar(1.15);
    this.ceremonyRing.renderOrder = 4;
    if (this.ceremonyRing.material) this.ceremonyRing.material.depthTest = false;
  }

  placeHeldRing(person, on) {
    if (!person) return;
    if (!on) {
      if (person.heldRing) {
        person.root.remove(person.heldRing);
        person.heldRing = null;
      }
      return;
    }
    if (!person.heldRing) {
      person.heldRing = this.makeGoldRing(0.03);
      person.root.add(person.heldRing);
    }
    person.root.updateMatrixWorld(true);
    const hand = findBone(person.root, "mixamorig:RightHand") || findBone(person.root, "mixamorig:LeftHand");
    if (hand) {
      const hw = new THREE.Vector3();
      hand.getWorldPosition(hw);
      person.root.worldToLocal(hw);
      person.heldRing.position.copy(hw);
    } else {
      person.heldRing.position.set(0.16, 1.02, 0.12);
    }
    person.heldRing.rotation.x = Math.PI / 2.2;
    person.heldRing.rotation.y += 0.03;
  }

  burstRingExchange(x, y, zone) {
    const indoor = zone && zone !== "hood";
    const px = indoor ? (x - 320) * 0.016 : mapX(x);
    const pz = indoor ? (y - 360) * 0.016 : mapZ(y);
    const ring = this.makeGoldRing(0.038);
    ring.position.set(px, 1.22, pz);
    ring.userData.life = 2.8;
    ring.userData.rise = 0.18;
    this.scene.add(ring);
    this.hearts = this.hearts || [];
    this.hearts.push(ring);
    for (let i = 0; i < 8; i++) {
      const spark = new THREE.Mesh(
        new THREE.SphereGeometry(0.025, 8, 8),
        new THREE.MeshStandardMaterial({ color: 0xfff4c8, emissive: 0xf0d36a, emissiveIntensity: 0.8 })
      );
      spark.position.set(px + (Math.random() - 0.5) * 0.35, 1.3 + Math.random() * 0.25, pz + (Math.random() - 0.5) * 0.35);
      spark.userData.life = 1.4 + Math.random() * 0.5;
      spark.userData.rise = 0.4;
      this.scene.add(spark);
      this.hearts.push(spark);
    }
  }

  burstConfetti(x, y, zone) {
    const indoor = zone && zone !== "hood";
    const px = indoor ? (x - 320) * 0.016 : mapX(x);
    const pz = indoor ? (y - 360) * 0.016 : mapZ(y);
    const colors = [0xf0d36a, 0xfff4c8, 0xf7e7a8, 0xffffff, 0xe8c872];
    this.confetti = this.confetti || [];
    for (let i = 0; i < 28; i++) {
      const bit = new THREE.Mesh(
        new THREE.BoxGeometry(0.05, 0.012, 0.08),
        new THREE.MeshStandardMaterial({ color: colors[i % colors.length], emissive: 0xc9a227, emissiveIntensity: 0.25, roughness: 0.4 })
      );
      bit.position.set(px + (Math.random() - 0.5) * 0.8, 1.7 + Math.random() * 0.6, pz + (Math.random() - 0.5) * 0.8);
      bit.userData.life = 2.4 + Math.random() * 0.8;
      bit.userData.vy = -0.35 - Math.random() * 0.35;
      bit.userData.spin = (Math.random() - 0.5) * 6;
      this.scene.add(bit);
      this.confetti.push(bit);
    }
  }

  tickConfetti(dt) {
    if (!this.confetti) return;
    this.confetti = this.confetti.filter((bit) => {
      bit.userData.life -= dt;
      bit.position.y += bit.userData.vy * dt;
      bit.rotation.x += bit.userData.spin * dt;
      bit.rotation.z += bit.userData.spin * 0.6 * dt;
      if (bit.userData.life <= 0 || bit.position.y < 0.05) {
        this.scene.remove(bit);
        return false;
      }
      return true;
    });
  }

  burstHearts(x, y, zone, color) {
    const indoor = zone && zone !== "hood";
    const px = indoor ? (x - 320) * 0.016 : mapX(x);
    const pz = indoor ? (y - 360) * 0.016 : mapZ(y);
    for (let i = 0; i < 7; i++) {
      const heart = new THREE.Mesh(
        new THREE.SphereGeometry(0.06, 8, 8),
        new THREE.MeshStandardMaterial({ color: color || 0xe27aa3, emissive: 0xc45380, emissiveIntensity: 0.35 })
      );
      heart.position.set(px + (Math.random() - 0.5) * 0.3, 1.3, pz + (Math.random() - 0.5) * 0.3);
      heart.userData.life = 1.6 + Math.random() * 0.4;
      heart.userData.rise = 0.55 + Math.random() * 0.35;
      this.scene.add(heart);
      this.hearts = this.hearts || [];
      this.hearts.push(heart);
    }
  }

  tickHearts(dt) {
    if (!this.hearts) return;
    this.hearts = this.hearts.filter((heart) => {
      heart.userData.life -= dt;
      heart.position.y += heart.userData.rise * dt;
      heart.material.opacity = Math.max(0, heart.userData.life);
      heart.material.transparent = true;
      if (heart.userData.life <= 0) {
        this.scene.remove(heart);
        return false;
      }
      return true;
    });
  }

  tickFountain(t) {
    this.fountainBits.forEach((drop) => {
      const a = t * 2.2 + drop.userData.phase * Math.PI * 2;
      drop.position.set(Math.cos(a) * 0.28, 1.45 + Math.abs(Math.sin(a * 1.4)) * 0.45, Math.sin(a) * 0.28);
    });
    this.tickWater(t);
  }

  rememberBind(person) {
    if (!person || person.bindPose) return;
    person.bindPose = {};
    person.root.traverse((o) => {
      if (!o.isBone) return;
      person.bindPose[o.name] = { q: o.quaternion.clone(), p: o.position.clone() };
    });
  }

  restoreBind(person) {
    if (!person || !person.bindPose) return;
    Object.keys(person.bindPose).forEach((name) => {
      const bone = person.root.getObjectByName(name);
      const bind = person.bindPose[name];
      if (!bone || !bind) return;
      bone.quaternion.copy(bind.q);
      bone.position.copy(bind.p);
    });
  }

  applyPose(person, pose, side) {
    if (!person) return;
    this.rememberBind(person);
    const bone = (name) => findBone(person.root, name);
    person.root.rotation.x = 0;
    person.root.rotation.z = 0;
    if (!pose) {
      if (person.posed) {
        this.restoreBind(person);
        person.posed = false;
      }
      return;
    }
    person.posed = true;
    const tilt = side || 1;
    const sway = Math.sin(performance.now() / 300) * 0.045;
    if (pose === "sit") {
      const hips = bone("mixamorig:Hips");
      if (hips && person.bindPose && person.bindPose[hips.name]) hips.position.y = person.bindPose[hips.name].p.y - 0.38;
      const spine = bone("mixamorig:Spine");
      if (spine) spine.rotation.x = 0.08;
      const bend = (name, axis, angle) => {
        const b = bone(name);
        const bind = b && person.bindPose && person.bindPose[b.name];
        if (!b || !bind) return;
        b.quaternion.copy(bind.q);
        if (axis === "x") b.rotateX(angle);
        else b.rotateZ(angle);
      };
      bend("mixamorig:LeftUpLeg", "x", -1.45);
      bend("mixamorig:RightUpLeg", "x", -1.45);
      bend("mixamorig:LeftLeg", "x", 1.45);
      bend("mixamorig:RightLeg", "x", 1.45);
      const lArm = bone("mixamorig:LeftArm");
      const rArm = bone("mixamorig:RightArm");
      if (lArm) { lArm.rotation.z = 0.22; lArm.rotation.x = -0.18; }
      if (rArm) { rArm.rotation.z = -0.22; rArm.rotation.x = -0.18; }
    } else if (pose === "lie") {
      person.root.rotation.x = -Math.PI / 2;
    } else if (pose === "kiss") {
      person.root.rotation.x = 0.28;
      person.root.rotation.z = sway;
      const spine = bone("mixamorig:Spine") || bone("mixamorig:Spine1");
      const spine1 = bone("mixamorig:Spine1");
      const head = bone("mixamorig:Head") || bone("mixamorig:Neck");
      if (spine) spine.rotation.x = 0.55;
      if (spine1) spine1.rotation.x = 0.28;
      if (head) { head.rotation.x = 0.48; head.rotation.z = tilt * 0.36; }
      const lArm = bone("mixamorig:LeftArm");
      const rArm = bone("mixamorig:RightArm");
      if (lArm) { lArm.rotation.x = -0.72; lArm.rotation.z = 0.42; }
      if (rArm) { rArm.rotation.x = -0.72; rArm.rotation.z = -0.42; }
    } else if (pose === "hug") {
      person.root.rotation.z = sway * 0.7;
      const spine = bone("mixamorig:Spine");
      const head = bone("mixamorig:Head") || bone("mixamorig:Neck");
      if (spine) spine.rotation.x = 0.18;
      if (head) head.rotation.y = tilt * 0.42;
      const lArm = bone("mixamorig:LeftArm");
      const rArm = bone("mixamorig:RightArm");
      const lFore = bone("mixamorig:LeftForeArm");
      const rFore = bone("mixamorig:RightForeArm");
      if (lArm) { lArm.rotation.x = -1.15; lArm.rotation.z = 0.62; }
      if (rArm) { rArm.rotation.x = -1.15; rArm.rotation.z = -0.62; }
      if (lFore) lFore.rotation.y = 0.7;
      if (rFore) rFore.rotation.y = -0.7;
    } else if (pose === "dance") {
      const t = performance.now() / 160;
      person.root.rotation.z = Math.sin(t) * 0.12;
      const lArm = bone("mixamorig:LeftArm");
      const rArm = bone("mixamorig:RightArm");
      if (lArm) lArm.rotation.z = 0.9 + Math.sin(t) * 0.25;
      if (rArm) rArm.rotation.z = -0.9 - Math.sin(t) * 0.25;
    } else if (pose === "sick") {
      person.root.rotation.x = 0.55;
      const spine = bone("mixamorig:Spine");
      const head = bone("mixamorig:Head") || bone("mixamorig:Neck");
      if (spine) spine.rotation.x = 0.45;
      if (head) head.rotation.x = 0.35;
    } else if (pose === "preg") {
      const lArm = bone("mixamorig:LeftArm");
      const rArm = bone("mixamorig:RightArm");
      if (lArm) { lArm.rotation.x = -0.55; lArm.rotation.z = 0.35; }
      if (rArm) { rArm.rotation.x = -0.55; rArm.rotation.z = -0.35; }
    } else if (pose === "yoga") {
      const bend = (name, x, z) => {
        const b = bone(name);
        const bind = b && person.bindPose && person.bindPose[b.name];
        if (!b || !bind) return;
        b.quaternion.copy(bind.q);
        if (x) b.rotateX(x);
        if (z) b.rotateZ(z);
      };
      const raiseArms = (z) => {
        bend("mixamorig:LeftArm", -0.25, z);
        bend("mixamorig:RightArm", -0.25, -z);
        bend("mixamorig:LeftForeArm", -0.2, 0);
        bend("mixamorig:RightForeArm", -0.2, 0);
      };
      const phase = person.yogaPhase || "lotus";
      const breath = Math.sin(performance.now() / 420) * 0.06;
      const hips = bone("mixamorig:Hips");
      const spine = bone("mixamorig:Spine");
      if (phase === "lotus") {
        if (hips && person.bindPose && person.bindPose[hips.name]) hips.position.y = person.bindPose[hips.name].p.y - 0.55;
        if (spine) spine.rotation.x = 0.02 + breath;
        bend("mixamorig:LeftUpLeg", -1.55, 1.05);
        bend("mixamorig:RightUpLeg", -1.55, -1.05);
        bend("mixamorig:LeftLeg", 1.7, 0);
        bend("mixamorig:RightLeg", 1.7, 0);
        raiseArms(1.15 + breath);
      } else {
        if (spine) spine.rotation.x = -0.04;
        bend("mixamorig:LeftUpLeg", -0.12, 0);
        bend("mixamorig:RightUpLeg", -1.2, -0.7);
        bend("mixamorig:RightLeg", 1.45, 0);
        raiseArms(2.35);
      }
    }
  }

  addStrip(x, y, w, h, color, lift) {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(Math.max(0.2, w * SCALE), Math.max(0.2, h * SCALE)),
      new THREE.MeshStandardMaterial({ color: color, roughness: 0.9 })
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(mapX(x + w / 2), lift || 0.03, mapZ(y + h / 2));
    mesh.receiveShadow = true;
    this.hood.add(mesh);
    return mesh;
  }

  addCrosswalk(x, y, vertical) {
    for (let i = 0; i < 5; i++) {
      const stripe = box(vertical ? 0.18 : 0.55, 0.02, vertical ? 0.55 : 0.18, 0xf4f1ea);
      stripe.position.set(
        mapX(x) + (vertical ? 0 : (i - 2) * 0.28),
        0.045,
        mapZ(y) + (vertical ? (i - 2) * 0.28 : 0)
      );
      this.hood.add(stripe);
    }
  }

  addGreenery() {
    [[180, 620], [360, 250], [700, 300], [1040, 300], [1380, 280], [1560, 640], [420, 980], [1180, 980], [200, 1120], [860, 1280], [620, 1420], [1500, 1200]].forEach((p, i) => {
      const bush = new THREE.Group();
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.42 + (i % 3) * 0.06, 12, 10), mat(i % 2 ? 0x3f7d4c : 0x5d9a58, { roughness: 0.9 }));
      leaf.position.y = 0.38;
      leaf.castShadow = true;
      bush.add(leaf);
      const leaf2 = leaf.clone();
      leaf2.scale.setScalar(0.72);
      leaf2.position.set(0.28, 0.32, 0.1);
      bush.add(leaf2);
      bush.position.set(mapX(p[0]), 0, mapZ(p[1]));
      this.hood.add(bush);
    });
  }

  addRoadLoop() {
    const roads = [
      [40, 28, 1580, 56],
      [40, 300, 1580, 52],
      [40, 640, 1580, 52],
      [40, 900, 1580, 52],
      [40, 1220, 1580, 52],
      [40, 1488, 1580, 52],
      [36, 28, 52, 1512],
      [360, 28, 48, 1512],
      [980, 28, 48, 1512],
      [1588, 28, 52, 1512]
    ];
    roads.forEach((r) => {
      this.addStrip(r[0], r[1], r[2], r[3], 0x4a4f55, 0.03);
      if (r[2] > r[3]) this.addStrip(r[0], r[1] + r[3] / 2 - 2, r[2], 4, 0xe8e2d4, 0.036);
      else this.addStrip(r[0] + r[2] / 2 - 2, r[1], 4, r[3], 0xe8e2d4, 0.036);
      if (r[2] > r[3]) {
        this.addStrip(r[0], r[1] - 16, r[2], 14, 0xd9cfc0, 0.028);
        this.addStrip(r[0], r[1] + r[3] + 2, r[2], 14, 0xd9cfc0, 0.028);
      } else {
        this.addStrip(r[0] - 16, r[1], 14, r[3], 0xd9cfc0, 0.028);
        this.addStrip(r[0] + r[2] + 2, r[1], 14, r[3], 0xd9cfc0, 0.028);
      }
    });
    [[62, 54], [384, 54], [1004, 54], [1614, 54], [62, 326], [384, 326], [1004, 326], [1614, 326], [62, 666], [384, 666], [1004, 666], [1614, 666], [62, 926], [384, 926], [1004, 926], [1614, 926], [62, 1246], [384, 1246], [1004, 1246], [1614, 1246], [62, 1514], [1004, 1514], [1614, 1514]].forEach((p) => {
      this.hood.add(this.makeLamp(mapX(p[0]), mapZ(p[1])));
    });
    [[384, 326], [1004, 326], [1614, 326], [384, 666], [1004, 666], [1614, 666], [384, 926], [1004, 926], [1614, 926], [384, 1246], [1004, 1246]].forEach((p, i) => {
      this.addCrosswalk(p[0], p[1], i % 2 === 0);
    });
  }

  addPlaza(x, y) {
    this.addStrip(x - 150, y - 120, 300, 240, 0xcfc6b6, 0.025);
    this.hood.add(this.makeBench(mapX(x - 70), mapZ(y + 40), 0.2));
    this.hood.add(this.makeBench(mapX(x + 78), mapZ(y - 36), -2.6));
    this.addFlowers(mapX(x - 90), mapZ(y - 70), 0xe27aa3, "garden");
    this.addFlowers(mapX(x + 96), mapZ(y + 64), 0xf0d36a, "garden");
    this.addFlowers(mapX(x - 40), mapZ(y + 88), 0xffffff, "garden");
    this.addFlowers(mapX(x + 48), mapZ(y - 92), 0xf4a7c1, "garden");
  }

  addDistrictLots() {
    [[400, 50, 250, 220], [675, 50, 250, 220], [950, 50, 250, 220], [1230, 55, 240, 210], [400, 330, 310, 250], [770, 340, 300, 240], [1120, 330, 280, 230], [50, 60, 280, 220], [50, 330, 300, 240]].forEach((lot) => {
      this.addStrip(lot[0], lot[1], lot[2], lot[3], 0x8fbf78, 0.018);
      this.addStrip(lot[0] + 18, lot[1] + lot[3] - 28, 36, 26, 0xc4b49a, 0.022);
    });
    [[400, 48], [720, 48], [1080, 58], [1400, 70], [390, 330], [740, 340], [1090, 330], [40, 70], [40, 340]].forEach((p, i) => {
      this.hood.add(this.makeTree(mapX(p[0]), mapZ(p[1]), 0.95 + (i % 3) * 0.1));
    });
  }

  addPark() {
    this.addStrip(80, 1280, 820, 180, 0xd8c7a4, 0.02);
    this.addStrip(430, 1260, 28, 150, 0xc4a574, 0.03);
    const pond = new THREE.Mesh(
      new THREE.CircleGeometry(2.6, 28),
      new THREE.MeshStandardMaterial({ color: 0x4aa8c4, transparent: true, opacity: 0.82, roughness: 0.12, metalness: 0.18, emissive: 0x2f7f98, emissiveIntensity: 0.12 })
    );
    pond.rotation.x = -Math.PI / 2;
    pond.position.set(mapX(430), 0.04, mapZ(1340));
    pond.userData.water = true;
    this.waterMeshes.push(pond);
    this.hood.add(pond);
    const bridge = new THREE.Group();
    const deck = box(3.4, 0.1, 0.9, 0x8a5a32);
    deck.position.y = 0.28;
    bridge.add(deck);
    [-1.5, 1.5].forEach((sx) => {
      const rail = box(0.08, 0.42, 0.9, 0xc4a574);
      rail.position.set(sx, 0.5, 0);
      bridge.add(rail);
    });
    bridge.position.set(mapX(430), 0, mapZ(1340));
    this.hood.add(bridge);
    [[220, 1320], [620, 1300], [300, 1420], [700, 1410], [160, 1400], [780, 1360]].forEach((p, i) => {
      this.hood.add(this.makeTree(mapX(p[0]), mapZ(p[1]), 1 + (i % 3) * 0.12));
    });
    this.hood.add(this.makeBench(mapX(280), mapZ(1290), 0.4));
    this.hood.add(this.makeBench(mapX(600), mapZ(1388), -2.2));
    this.hood.add(this.makeBench(mapX(500), mapZ(1288), 3.1));
    this.addFlowers(mapX(250), mapZ(1360), 0xe27aa3, "garden");
    this.addFlowers(mapX(640), mapZ(1320), 0xf0d36a, "garden");
    this.addFlowers(mapX(360), mapZ(1410), 0xffffff, "garden");
    this.addFlowers(mapX(720), mapZ(1295), 0xc9a0dc, "garden");
  }

  addWaterfront() {
    const water = new THREE.Mesh(
      new THREE.PlaneGeometry(10.5, 58),
      new THREE.MeshStandardMaterial({ color: 0x3d8fb0, transparent: true, opacity: 0.86, roughness: 0.14, metalness: 0.22, emissive: 0x1f6f8c, emissiveIntensity: 0.1 })
    );
    water.rotation.x = -Math.PI / 2;
    water.position.set(mapX(1860), 0.03, 0);
    water.userData.water = true;
    this.waterMeshes.push(water);
    this.hood.add(water);
    this.addStrip(1648, 40, 90, 1480, 0xd9c7a4, 0.026);
    const pier = new THREE.Group();
    const deck = box(5.6, 0.12, 1.5, 0x8a5a32);
    deck.position.y = 0.22;
    pier.add(deck);
    for (let i = 0; i < 6; i++) {
      const post = cyl(0.07, 0.08, 0.7, 0x6a4324, 8);
      post.position.set(-2.2 + i * 0.9, 0.05, i % 2 ? 0.62 : -0.62);
      pier.add(post);
    }
    pier.position.set(mapX(1760), 0, mapZ(760));
    this.markPick(pier, { type: "brygge", id: "brygge" });
    this.addHitPad(pier, 5.6, 0.8, 1.6);
    this.hood.add(pier);
    const boat = new THREE.Group();
    const hull = box(1.8, 0.28, 0.62, 0xf4f1ea);
    hull.position.y = 0.16;
    boat.add(hull);
    const mast = cyl(0.03, 0.035, 1.7, 0x6a4324, 8);
    mast.position.y = 1.05;
    boat.add(mast);
    const sail = box(0.04, 1.15, 0.85, 0xf7f4ee);
    sail.position.set(0.08, 1.05, 0.2);
    boat.add(sail);
    boat.position.set(mapX(1880), 0.05, mapZ(860));
    boat.userData.baseY = 0.05;
    this.sailboat = boat;
    this.hood.add(boat);
    [[1688, 520], [1688, 980], [1688, 1280]].forEach((p) => {
      const lounger = box(0.7, 0.12, 1.5, 0xf4efe6);
      lounger.position.set(mapX(p[0]), 0.16, mapZ(p[1]));
      this.hood.add(lounger);
      const back = box(0.7, 0.42, 0.1, 0xe7d7c3);
      back.position.set(mapX(p[0]), 0.38, mapZ(p[1]) - 0.7);
      this.hood.add(back);
    });
    this.hood.add(this.makeBench(mapX(1670), mapZ(700), 1.57));
    this.hood.add(this.makeBench(mapX(1670), mapZ(1100), 1.57));
    [[1660, 200], [1660, 640], [1660, 1040], [1660, 1400]].forEach((p, i) => {
      this.hood.add(this.makeTree(mapX(p[0]), mapZ(p[1]), 0.9 + (i % 2) * 0.1));
    });
  }

  makeCar(spec) {
    const g = new THREE.Group();
    g.name = spec.id;
    const bodyColor = spec.mercedes ? 0x2a3036 : spec.color;
    const body = box(spec.mercedes ? 2.35 : 2.15, spec.mercedes ? 0.52 : 0.48, spec.mercedes ? 1.05 : 0.98, bodyColor, { metalness: spec.mercedes ? 0.62 : 0.35, roughness: spec.mercedes ? 0.22 : 0.32 });
    body.position.y = 0.46;
    g.add(body);
    if (spec.mercedes) {
      const roof = box(1.35, 0.08, 0.96, 0xc5ced4, { metalness: 0.55, roughness: 0.2 });
      roof.position.set(-0.08, 1.16, 0);
      g.add(roof);
      const grille = box(0.08, 0.22, 0.62, 0xd5dde2, { metalness: 0.7, roughness: 0.18 });
      grille.position.set(1.16, 0.46, 0);
      g.add(grille);
      const emblem = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.012, 8, 18), mat(0xe8eef2, { metalness: 0.8, roughness: 0.16 }));
      emblem.rotation.y = Math.PI / 2;
      emblem.position.set(1.22, 0.5, 0);
      g.add(emblem);
      const plate = box(0.04, 0.1, 0.32, 0xf4f7f2);
      plate.position.set(1.2, 0.28, 0);
      g.add(plate);
      const plateText = box(0.02, 0.04, 0.22, 0x1d3340);
      plateText.position.set(1.23, 0.28, 0);
      g.add(plateText);
    }
    const cabin = box(spec.open ? 0.85 : 1.15, 0.42, 0.86, spec.open ? 0x1c1c1c : 0xd7e6ef, { metalness: 0.2, roughness: 0.18, transparent: !spec.open, opacity: spec.open ? 1 : 0.72 });
    cabin.position.set(spec.open ? -0.12 : -0.05, 0.9, 0);
    g.add(cabin);
    const nose = box(0.28, 0.16, 0.7, spec.mercedes ? 0xc5ced4 : bodyColor, { metalness: 0.45, roughness: 0.28 });
    nose.position.set(0.98, 0.4, 0);
    g.add(nose);
    const wheels = [];
    [[-0.66, 0.52], [0.66, 0.52], [-0.66, -0.52], [0.66, -0.52]].forEach((p) => {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.14, 14), mat(0x1a1a1a, { roughness: 0.7 }));
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(p[0], 0.16, p[1]);
      g.add(wheel);
      wheels.push(wheel);
    });
    const lampL = new THREE.Mesh(new THREE.SphereGeometry(spec.mercedes ? 0.045 : 0.06, 10, 8), mat(0xfff4d2, { emissive: spec.mercedes ? 0xdff6ff : 0xffe2a8, emissiveIntensity: spec.mercedes ? 0.55 : 0.15 }));
    lampL.position.set(1.12, 0.48, 0.3);
    g.add(lampL);
    const lampR = lampL.clone();
    lampR.position.z = -0.24;
    if (spec.mercedes) {
      const ledL = box(0.04, 0.03, 0.28, 0xeaf7ff, { emissive: 0xd7f3ff, emissiveIntensity: 0.7 });
      ledL.position.set(1.16, 0.5, 0.32);
      g.add(ledL);
      const ledR = ledL.clone();
      ledR.position.z = -0.32;
      g.add(ledR);
    }
    g.add(lampR);
    g.userData.wheels = wheels;
    g.userData.lamps = [lampL, lampR];
    this.markPick(g, { type: "car", id: spec.id });
    this.addHitPad(g, 2.3, 1.1, 1.2);
    return g;
  }

  addCars() {
    this.cars = {};
    [
      { id: "ev", color: 0xdfe7ea, x: 565, y: 326, rot: 1.57 },
      { id: "sport", color: 0xc62828, open: true, x: 1614, y: 926, rot: 0 },
      { id: "hatch", color: 0xf3ead7, x: 1004, y: 666, rot: 1.57 },
      { id: "mercedes", color: 0x2a3036, mercedes: true, x: 1168, y: 292, rot: 1.57 }
    ].forEach((spec) => {
      const car = this.makeCar(spec);
      car.position.set(mapX(spec.x), 0, mapZ(spec.y));
      car.rotation.y = spec.rot;
      car.userData.game = { x: spec.x, y: spec.y, rot: spec.rot };
      this.hood.add(car);
      this.cars[spec.id] = car;
    });
  }

  placeCar(id, x, y, rot, speed) {
    const car = this.cars && this.cars[id];
    if (!car) return;
    car.position.set(mapX(x), 0, mapZ(y));
    if (rot != null) car.rotation.y = rot;
    car.userData.game = { x: x, y: y, rot: car.rotation.y };
    const spin = (speed || 0) * 0.08;
    (car.userData.wheels || []).forEach((wheel) => { wheel.rotation.x += spin; });
    (car.userData.lamps || []).forEach((lamp) => {
      if (lamp.material) lamp.material.emissiveIntensity = speed > 0.2 ? 1.1 : 0.2;
    });
  }

  holdCafe(person, kind) {
    if (!person || !person.root) return;
    const old = person.root.getObjectByName("cafe-hold");
    if (!kind) {
      if (old) person.root.remove(old);
      return;
    }
    if (old && old.userData.kind === kind) return;
    if (old) person.root.remove(old);
    const g = new THREE.Group();
    g.name = "cafe-hold";
    g.userData.kind = kind;
    const cup = cyl(0.035, 0.03, 0.07, 0xf7f1e4, 10);
    cup.position.set(0.16, 0.92, 0.16);
    g.add(cup);
    const coffee = cyl(0.028, 0.028, 0.012, 0x6b4226, 10);
    coffee.position.set(0.16, 0.96, 0.16);
    g.add(coffee);
    if (kind === "kanel" || kind === "both") {
      const bun = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), mat(0xd4a054, { roughness: 0.65 }));
      bun.scale.set(1.15, 0.7, 0.9);
      bun.position.set(0.22, 0.9, 0.1);
      g.add(bun);
    }
    person.root.add(g);
  }

  makeHobby(kind) {
    const g = new THREE.Group();
    if (kind === "easel") {
      const legL = cyl(0.025, 0.025, 1.35, 0xc4a574, 8);
      legL.position.set(-0.22, 0.68, 0.08);
      legL.rotation.z = 0.18;
      g.add(legL);
      const legR = legL.clone();
      legR.position.x = 0.22;
      legR.rotation.z = -0.18;
      g.add(legR);
      const canvas = box(0.62, 0.78, 0.04, 0xf7f1e4);
      canvas.position.set(0, 1.05, 0);
      g.add(canvas);
      const paint = box(0.42, 0.28, 0.02, 0x7eafc4);
      paint.position.set(0, 1.12, 0.03);
      g.add(paint);
    } else if (kind === "guitar") {
      const stand = cyl(0.03, 0.04, 0.7, 0x3d4a52, 8);
      stand.position.y = 0.35;
      g.add(stand);
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 10), mat(0xc4a574, { roughness: 0.45 }));
      body.scale.set(1, 1.15, 0.35);
      body.position.y = 0.85;
      g.add(body);
      const neck = box(0.06, 0.7, 0.04, 0x8a5a32);
      neck.position.set(0, 1.35, 0);
      g.add(neck);
    } else if (kind === "yoga") {
      const matPad = box(1.05, 0.04, 1.85, 0x3d8f86);
      matPad.position.y = 0.03;
      g.add(matPad);
      const edge = box(1.12, 0.02, 1.92, 0x2f6f68);
      edge.position.y = 0.015;
      g.add(edge);
      const roll = cyl(0.09, 0.09, 1.05, 0x2a645e, 12);
      roll.rotation.z = Math.PI / 2;
      roll.position.set(0, 0.12, -0.88);
      g.add(roll);
    } else {
      const boxA = box(0.9, 0.28, 0.38, 0xc4a574);
      boxA.position.y = 0.16;
      g.add(boxA);
      const soil = box(0.82, 0.06, 0.3, 0x5a4634);
      soil.position.y = 0.3;
      g.add(soil);
      for (let i = 0; i < 4; i++) {
        const herb = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), mat(0x4f8a45));
        herb.position.set(-0.28 + i * 0.18, 0.4, 0);
        g.add(herb);
      }
    }
    return g;
  }

  addHobbyStations() {
    const spots = [
      { kind: "easel", type: "easel", x: 300, y: 1200 },
      { kind: "guitar", type: "guitar", x: 620, y: 1188 },
      { kind: "yoga", type: "yoga", x: 280, y: 1360 },
      { kind: "herbs", type: "herbs", x: 700, y: 1400 }
    ];
    spots.forEach((spot) => {
      const mesh = this.makeHobby(spot.kind);
      mesh.position.set(mapX(spot.x), 0, mapZ(spot.y));
      this.markPick(mesh, { type: spot.type, id: spot.type });
      this.addHitPad(mesh, 0.9, 1.2, 0.9);
      this.hood.add(mesh);
    });
  }

  addHomeHobbies(house) {
    const easel = this.makeHobby("easel");
    easel.position.set(2.15, 0, 0.15);
    easel.scale.setScalar(0.85);
    this.markPick(easel, { type: "easel", house: house });
    this.room.add(easel);
    const guitar = this.makeHobby("guitar");
    guitar.position.set(2.85, 0, 0.55);
    this.markPick(guitar, { type: "guitar", house: house });
    this.room.add(guitar);
    const yoga = this.makeHobby("yoga");
    yoga.position.set(-2.05, 0, 4.05);
    yoga.rotation.y = 0.15;
    this.markPick(yoga, { type: "yoga", house: house });
    this.addHitPad(yoga, 1.2, 0.4, 1.9);
    this.room.add(yoga);
    const herbs = this.makeHobby("herbs");
    herbs.position.set(-4.6, 0, 1.7);
    this.markPick(herbs, { type: "herbs", house: house });
    this.room.add(herbs);
  }

  makeVenue(x, z, id) {
    const g = new THREE.Group();
    const palette = {
      bibliotek: { wall: 0xf4f1ea, trim: 0xc4a574, roof: 0x8d9aa3 },
      kafe: { wall: 0xf7efe4, trim: 0xb08968, roof: 0xa56b45 },
      bar: { wall: 0x4a4038, trim: 0xc4a574, roof: 0x6e5644 },
      museum: { wall: 0xeef2f4, trim: 0x8aa4b5, roof: 0x7f93a3 },
      kino: { wall: 0x3a3344, trim: 0xc4922a, roof: 0x5a4a3a }
    }[id] || { wall: 0xf4f1ea, trim: 0xc4a574, roof: 0x3d4a52 };
    const patio = box(5.2, 0.08, 4.2, 0xd5cfc4);
    patio.position.y = 0.04;
    g.add(patio);
    const body = box(4.4, 2.7, 3.4, palette.wall);
    body.position.y = 1.4;
    g.add(body);
    const roof = box(4.8, 0.12, 3.8, palette.roof);
    roof.position.y = 2.82;
    g.add(roof);
    const glass = this.nordicWindow(id === "bibliotek" || id === "museum" ? 2.6 : 1.8, 2.15);
    glass.position.set(-0.7, 1.45, 1.72);
    g.add(glass);
    const glass2 = this.nordicWindow(1.2, 2.15);
    glass2.position.set(1.35, 1.45, 1.72);
    g.add(glass2);
    const slat = box(0.08, 2.4, 3.2, palette.trim);
    slat.position.set(-2.15, 1.3, 0);
    g.add(slat);
    if (id === "kino") {
      const marquee = box(2.6, 0.42, 0.16, 0xc4922a);
      marquee.position.set(0, 2.45, 1.82);
      g.add(marquee);
    }
    if (id === "kafe") {
      const awning = box(2.4, 0.08, 0.8, 0xc4785a);
      awning.position.set(0, 2.15, 2.05);
      g.add(awning);
      [[-1.7, 2.7], [1.7, 2.7]].forEach((p) => {
        const table = cyl(0.38, 0.38, 0.08, 0xf4efe6, 16);
        table.position.set(p[0], 0.72, p[1]);
        g.add(table);
        const stem = cyl(0.05, 0.06, 0.68, 0x8a5a32, 8);
        stem.position.set(p[0], 0.36, p[1]);
        g.add(stem);
        const chair = box(0.38, 0.08, 0.38, 0xc4785a);
        chair.position.set(p[0], 0.42, p[1] + 0.55);
        g.add(chair);
        const cup = cyl(0.06, 0.05, 0.08, 0xf7f4ee, 10);
        cup.position.set(p[0], 0.8, p[1]);
        g.add(cup);
      });
    }
    const door = box(0.9, 1.9, 0.1, palette.trim);
    door.position.set(0.15, 0.98, 1.74);
    this.markPick(door, { type: "door", house: id });
    g.add(door);
    g.position.set(x, 0, z);
    return g;
  }

  buildVenueInterior(kind, houseId) {
    const house = houseId || kind;
    if (kind === "library") {
      for (let i = 0; i < 5; i++) {
        const shelf = box(1.42, 3.05, 0.38, 0x6e4324);
        shelf.position.set(-4.15 + i * 1.72, 1.52, -4.82);
        this.markPick(shelf, { type: "books", house: house });
        this.room.add(shelf);
        const crown = box(1.5, 0.1, 0.44, 0x8a5a32);
        crown.position.set(-4.15 + i * 1.72, 3.08, -4.82);
        this.room.add(crown);
        for (let row = 0; row < 7; row++) {
          const books = box(1.22, 0.28, 0.22, [0x8a3b2a, 0x3a5f9a, 0x1f6b4a, 0xc4a574, 0x6b4a8b, 0xc45c26, 0x2f4f6f][row]);
          books.position.set(-4.15 + i * 1.72, 0.34 + row * 0.4, -4.6);
          this.room.add(books);
        }
      }
      const desk = box(2.4, 0.92, 0.86, 0x8a5a32);
      desk.position.set(0, 0.46, -1.55);
      this.markPick(desk, { type: "librarian", house: house });
      this.room.add(desk);
      const deskTop = box(2.55, 0.08, 0.96, 0xc4a574);
      deskTop.position.set(0, 0.96, -1.55);
      this.room.add(deskTop);
      const deskLamp = new THREE.Group();
      const deskStem = cyl(0.03, 0.04, 0.42, 0x6e4324, 8);
      deskStem.position.y = 0.21;
      deskLamp.add(deskStem);
      const deskShade = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.16, 12, 1, true), mat(0xf0d36a, { emissive: 0xffc978, emissiveIntensity: 0.55, side: THREE.DoubleSide }));
      deskShade.position.y = 0.46;
      deskLamp.add(deskShade);
      deskLamp.position.set(0.7, 1.0, -1.55);
      this.room.add(deskLamp);
      [[-2.5, 1.55], [2.45, 1.65]].forEach((p) => {
        const table = box(1.45, 0.08, 0.9, 0xd8b27a);
        table.position.set(p[0], 0.74, p[1]);
        this.markPick(table, { type: "study", house: house });
        this.room.add(table);
        [-0.42, 0.42].forEach((dx) => {
          const leg = cyl(0.04, 0.05, 0.7, 0x6e4324, 8);
          leg.position.set(p[0] + dx, 0.35, p[1]);
          this.room.add(leg);
        });
        [-0.55, 0.55].forEach((dz) => {
          const chair = box(0.38, 0.08, 0.38, 0x8a5a32);
          chair.position.set(p[0], 0.42, p[1] + dz);
          this.room.add(chair);
          const back = box(0.38, 0.42, 0.06, 0x6e4324);
          back.position.set(p[0], 0.66, p[1] + dz + (dz > 0 ? 0.16 : -0.16));
          this.room.add(back);
        });
        const lamp = new THREE.Group();
        const stem = cyl(0.025, 0.035, 0.38, 0xc4a574, 8);
        stem.position.y = 0.19;
        lamp.add(stem);
        const shade = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.14, 12, 1, true), mat(0xffe2a8, { emissive: 0xffc978, emissiveIntensity: 0.7, side: THREE.DoubleSide }));
        shade.position.y = 0.42;
        lamp.add(shade);
        const glow = new THREE.PointLight(0xffc978, 0.55, 3.2);
        glow.position.y = 0.38;
        lamp.add(glow);
        lamp.position.set(p[0], 0.78, p[1]);
        this.room.add(lamp);
      });
      const lounge = this.makeSofa(0xc4a574);
      lounge.position.set(-1.8, 0, 2.7);
      this.markPick(lounge, { type: "books", house: house });
      this.room.add(lounge);
      const plant = this.makePlant();
      plant.position.set(3.8, 0, 2.6);
      this.room.add(plant);
    } else if (kind === "bar") {
      const counter = box(3.6, 1.05, 0.7, 0x3d2a22);
      counter.position.set(0, 0.52, -2.4);
      this.markPick(counter, { type: "bar", house: house });
      this.room.add(counter);
      const top = box(3.8, 0.08, 0.82, 0xc4a574);
      top.position.set(0, 1.08, -2.4);
      this.room.add(top);
      [-1.2, 0, 1.2].forEach((x) => {
        const stool = cyl(0.22, 0.18, 0.62, 0x6e4334, 12);
        stool.position.set(x, 0.31, -1.5);
        this.markPick(stool, { type: "bar", house: house });
        this.room.add(stool);
      });
      const glow = new THREE.PointLight(0xffc978, 1.1, 8);
      glow.position.set(0, 2.4, -1.2);
      this.room.add(glow);
    } else if (kind === "museum") {
      [[-3.2, 0x7eafc4], [0, 0xe27aa3], [3.2, 0xc4a574]].forEach((p) => {
        const frame = box(1.5, 1.1, 0.08, 0xf7f1e4);
        frame.position.set(p[0], 1.8, -5.7);
        this.markPick(frame, { type: "art", house: house });
        this.room.add(frame);
        const art = box(1.2, 0.82, 0.03, p[1]);
        art.position.set(p[0], 1.8, -5.64);
        this.room.add(art);
      });
      const sculpture = new THREE.Mesh(new THREE.TorusKnotGeometry(0.38, 0.12, 48, 8), mat(0xd9c7a4, { metalness: 0.25, roughness: 0.35 }));
      sculpture.position.set(-1.8, 0.85, 0.4);
      this.markPick(sculpture, { type: "art", house: house });
      this.room.add(sculpture);
      const bust = cyl(0.28, 0.34, 1.1, 0xe7e1d6, 14);
      bust.position.set(2.1, 0.55, 0.2);
      this.markPick(bust, { type: "art", house: house });
      this.room.add(bust);
    } else if (kind === "cinema") {
      const canvas = document.createElement("canvas");
      canvas.width = 512;
      canvas.height = 288;
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#10141c";
      ctx.fillRect(0, 0, 512, 288);
      ctx.fillStyle = "#f4efe6";
      ctx.font = "bold 36px sans-serif";
      ctx.fillText("SimLiv Kino", 140, 150);
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      const frame = box(5.55, 2.95, 0.12, 0x1a1216);
      frame.position.set(-0.55, 1.9, -5.62);
      this.room.add(frame);
      const screen = new THREE.Mesh(
        new THREE.PlaneGeometry(5.2, 2.6),
        new THREE.MeshStandardMaterial({ map: tex, emissive: 0x88aacc, emissiveIntensity: 0.45, roughness: 0.28 })
      );
      screen.position.set(-0.55, 1.9, -5.52);
      this.markPick(screen, { type: "film", house: house });
      this.room.add(screen);
      this.cinemaScreen = { mesh: screen, canvas: canvas, ctx: ctx, tex: tex, title: "", t: 0 };
      for (let row = 0; row < 4; row++) {
        const riser = box(6.4, 0.12 + row * 0.08, 0.92, 0x3a242c);
        riser.position.set(0, 0.06 + row * 0.08, -1.85 + row * 0.98);
        this.room.add(riser);
        for (let col = 0; col < 5; col++) {
          const seat = new THREE.Group();
          const lift = row * 0.16;
          const cushion = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), mat(0x8d2748, { roughness: 0.62 }));
          cushion.scale.set(1.05, 0.42, 0.95);
          cushion.position.y = 0.28 + lift;
          seat.add(cushion);
          const back = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), mat(0x7a1f3d, { roughness: 0.58 }));
          back.scale.set(1.05, 1.05, 0.38);
          back.position.set(0, 0.58 + lift, 0.2);
          seat.add(back);
          [-0.28, 0.28].forEach((ax) => {
            const arm = box(0.08, 0.16, 0.42, 0x5a1830);
            arm.position.set(ax, 0.4 + lift, 0.02);
            seat.add(arm);
          });
          seat.position.set(-2.05 + col * 1.02, 0, -1.85 + row * 0.98);
          this.markPick(seat, { type: "film", house: house });
          this.room.add(seat);
        }
      }
      [[-5.55, -2.6], [-5.55, 0.2], [-5.55, 2.4], [-2.4, -5.55], [2.2, -5.55]].forEach((p) => {
        const onBack = p[1] < -5;
        const arm = box(onBack ? 0.08 : 0.22, 0.05, onBack ? 0.22 : 0.08, 0xc4a574);
        arm.position.set(onBack ? p[0] : p[0] + 0.16, 1.78, onBack ? p[1] + 0.16 : p[1]);
        this.room.add(arm);
        const shade = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), mat(0xffe2a8, { emissive: 0xffc978, emissiveIntensity: 1.05 }));
        shade.position.set(onBack ? p[0] : p[0] + 0.28, 1.64, onBack ? p[1] + 0.28 : p[1]);
        this.room.add(shade);
        const light = new THREE.PointLight(0xffc978, 0.55, 4.6);
        light.position.copy(shade.position);
        this.room.add(light);
      });
      const popcorn = box(1.35, 1.12, 0.72, 0xc62828);
      popcorn.position.set(4.15, 0.56, 2.45);
      this.markPick(popcorn, { type: "popcorn", house: house });
      this.room.add(popcorn);
      const stripe = box(1.35, 0.16, 0.74, 0xf7f1e4);
      stripe.position.set(4.15, 0.92, 2.45);
      this.room.add(stripe);
      const glass = box(1.2, 0.42, 0.08, 0xd7e6ef, { transparent: true, opacity: 0.35 });
      glass.position.set(4.15, 1.28, 2.12);
      this.room.add(glass);
      const bucket = cyl(0.13, 0.1, 0.24, 0xf7f1e4, 10);
      bucket.position.set(3.9, 1.24, 2.45);
      this.room.add(bucket);
      const bucket2 = cyl(0.13, 0.1, 0.24, 0xc62828, 10);
      bucket2.position.set(4.35, 1.24, 2.45);
      this.room.add(bucket2);
      const dim = new THREE.PointLight(0xffc978, 0.28, 10);
      dim.position.set(0, 2.6, 0.4);
      this.room.add(dim);
    } else if (kind === "cafe") {
      const counter = box(3.6, 0.92, 0.78, 0x8a5a32);
      counter.position.set(-0.2, 0.46, -3.15);
      this.markPick(counter, { type: "coffee", house: house });
      this.room.add(counter);
      const marble = box(3.75, 0.08, 0.9, 0xf4f1ea);
      marble.position.set(-0.2, 0.96, -3.15);
      this.room.add(marble);
      const machine = new THREE.Group();
      const body = box(0.72, 0.48, 0.42, 0x2c333a);
      body.position.y = 0.24;
      machine.add(body);
      const top = box(0.76, 0.08, 0.46, 0xc0c6ca);
      top.position.y = 0.52;
      machine.add(top);
      [-0.16, 0.16].forEach((x) => {
        const groupHead = cyl(0.05, 0.05, 0.12, 0x8d99a0, 10);
        groupHead.position.set(x, 0.18, 0.22);
        machine.add(groupHead);
      });
      const wand = cyl(0.015, 0.015, 0.22, 0xd9dee2, 8);
      wand.position.set(0.28, 0.28, 0.18);
      wand.rotation.z = 0.4;
      machine.add(wand);
      machine.position.set(-1.15, 1.0, -3.15);
      this.markPick(machine, { type: "coffee", house: house });
      this.room.add(machine);
      [[-0.35, 0xf7f1e4], [-0.12, 0xf4efe6], [0.12, 0xe7d3b0]].forEach((cup) => {
        const mug = cyl(0.055, 0.045, 0.1, cup[1], 12);
        mug.position.set(cup[0], 1.06, -2.95);
        this.room.add(mug);
      });
      const pastry = box(1.35, 0.62, 0.58, 0xd7e6ef, { transparent: true, opacity: 0.38 });
      pastry.position.set(1.45, 1.28, -3.12);
      this.markPick(pastry, { type: "pastry", house: house });
      this.room.add(pastry);
      const pastryBase = box(1.4, 0.12, 0.62, 0xc4a574);
      pastryBase.position.set(1.45, 1.02, -3.12);
      this.room.add(pastryBase);
      [[1.15, 0xd4a054], [1.45, 0xc4922a], [1.75, 0xe0b15a]].forEach((bun) => {
        const roll = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), mat(bun[1], { roughness: 0.7 }));
        roll.scale.set(1.15, 0.7, 0.9);
        roll.position.set(bun[0], 1.16, -3.05);
        this.room.add(roll);
      });
      const pastryGlass = box(1.38, 0.42, 0.08, 0xd7eef6, { transparent: true, opacity: 0.28 });
      pastryGlass.position.set(1.45, 1.42, -2.84);
      this.room.add(pastryGlass);
      [[1.22, -3.18, 0.55], [1.52, -3.2, -0.4], [1.78, -3.16, 0.2]].forEach((croissant) => {
        const pastry = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.028, 8, 12, Math.PI * 1.35), mat(0xd4a054, { roughness: 0.62 }));
        pastry.rotation.x = Math.PI / 2;
        pastry.rotation.z = croissant[2];
        pastry.position.set(croissant[0], 1.18, croissant[1]);
        this.room.add(pastry);
      });
      const shelf = box(2.4, 0.08, 0.28, 0x8a5a32);
      shelf.position.set(-1.35, 1.85, -3.42);
      this.room.add(shelf);
      [-2.15, -1.7, -1.25, -0.8].forEach((x, i) => {
        const cup = cyl(0.05, 0.042, 0.11, i % 2 ? 0xf7f1e4 : 0xe7d3b0, 12);
        cup.position.set(x, 1.95, -3.4);
        this.room.add(cup);
      });
      const hangL = cyl(0.012, 0.012, 0.42, 0xc4a574, 6);
      hangL.position.set(-3.15, 2.78, -5.42);
      this.room.add(hangL);
      const hangR = hangL.clone();
      hangR.position.x = -1.95;
      this.room.add(hangR);
      const board = box(1.55, 1.05, 0.06, 0x243028);
      board.position.set(-2.55, 2.22, -5.48);
      this.markPick(board, { type: "coffee", house: house });
      this.room.add(board);
      const chalk = document.createElement("canvas");
      chalk.width = 320;
      chalk.height = 220;
      const cctx = chalk.getContext("2d");
      cctx.fillStyle = "#243028";
      cctx.fillRect(0, 0, 320, 220);
      cctx.fillStyle = "#f4efe6";
      cctx.font = "bold 36px sans-serif";
      cctx.fillText("Kaffe", 108, 48);
      cctx.font = "26px sans-serif";
      cctx.fillText("Cappuccino  48", 62, 100);
      cctx.fillText("Kanelbolle  36", 68, 142);
      cctx.fillText("Filterkaffe  32", 64, 184);
      const chalkTex = new THREE.CanvasTexture(chalk);
      chalkTex.colorSpace = THREE.SRGBColorSpace;
      const menu = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 0.94), new THREE.MeshStandardMaterial({ map: chalkTex, roughness: 0.8 }));
      menu.position.set(-2.55, 2.22, -5.44);
      this.room.add(menu);
      [[-1.7, 0.7, 0xf4f1ea], [1.55, 1.15, 0xe7d3b0], [0.1, 2.35, 0xf7f1e4]].forEach((p) => {
        const table = cyl(0.48, 0.48, 0.07, p[2], 20);
        table.position.set(p[0], 0.74, p[1]);
        this.markPick(table, { type: "cafe", house: house });
        this.room.add(table);
        const stem = cyl(0.05, 0.07, 0.7, 0x8a5a32, 10);
        stem.position.set(p[0], 0.35, p[1]);
        this.room.add(stem);
        const cup = cyl(0.045, 0.038, 0.08, 0xf7f1e4, 10);
        cup.position.set(p[0] + 0.08, 0.82, p[1]);
        this.room.add(cup);
        [[-0.62, 0, 0], [0.62, 0, Math.PI], [0, 0.62, -Math.PI / 2]].forEach((c) => {
          const seat = cyl(0.22, 0.22, 0.07, 0xc4785a, 12);
          seat.position.set(p[0] + c[0], 0.42, p[1] + c[1]);
          this.room.add(seat);
          const cushion = cyl(0.2, 0.2, 0.04, 0xe8b39a, 12);
          cushion.position.set(p[0] + c[0], 0.47, p[1] + c[1]);
          this.room.add(cushion);
          const back = box(0.34, 0.32, 0.05, 0xc4785a);
          back.position.set(p[0] + c[0] + Math.sin(c[2]) * 0.16, 0.64, p[1] + c[1] + Math.cos(c[2]) * 0.16);
          back.rotation.y = c[2];
          this.room.add(back);
          const leg = cyl(0.03, 0.03, 0.38, 0x6e4324, 8);
          leg.position.set(p[0] + c[0], 0.19, p[1] + c[1]);
          this.room.add(leg);
        });
      });
      [[-2.2, 0.2], [1.8, -0.4]].forEach((p) => {
        const cord = cyl(0.012, 0.012, 0.7, 0xc4a574, 6);
        cord.position.set(p[0], 2.85, p[1]);
        this.room.add(cord);
        const globe = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 12), mat(0xfff1d2, { emissive: 0xffd9a0, emissiveIntensity: 0.7 }));
        globe.position.set(p[0], 2.42, p[1]);
        this.room.add(globe);
        const glow = new THREE.PointLight(0xffe2b8, 0.55, 4.5);
        glow.position.copy(globe.position);
        this.room.add(glow);
      });
      [[-4.4, -2.2], [4.3, 2.4], [4.2, -3.6]].forEach((p) => {
        const plant = this.makePlant();
        plant.position.set(p[0], 0, p[1]);
        this.room.add(plant);
      });
    }
  }

  showMovie(title) {
    if (!this.cinemaScreen) return;
    this.cinemaScreen.title = title || "Film";
    this.drawMovie(0);
  }

  drawMovie(t) {
    const screen = this.cinemaScreen;
    if (!screen || !screen.ctx) return;
    const ctx = screen.ctx;
    const title = screen.title || "SimLiv Kino";
    const sky = ctx.createLinearGradient(0, 0, 0, 288);
    sky.addColorStop(0, "#142033");
    sky.addColorStop(0.55, "#2a4d78");
    sky.addColorStop(1, "#1a3348");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 512, 288);
    ctx.fillStyle = "#f0d36a";
    ctx.beginPath();
    ctx.arc(408, 62 + Math.sin(t * 0.6) * 4, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#3d6b4a";
    ctx.beginPath();
    ctx.moveTo(0, 210);
    ctx.quadraticCurveTo(120, 150 + Math.sin(t) * 10, 250, 200);
    ctx.quadraticCurveTo(380, 240, 512, 176);
    ctx.lineTo(512, 288);
    ctx.lineTo(0, 288);
    ctx.fill();
    ctx.fillStyle = "#d7e6ef";
    ctx.fillRect(36 + (t * 46) % 380, 198, 78, 28);
    ctx.fillStyle = "rgba(8,12,18,0.55)";
    ctx.fillRect(0, 0, 512, 58);
    ctx.fillStyle = "#f7f1e4";
    ctx.font = "bold 26px sans-serif";
    ctx.fillText(title.slice(0, 28), 22, 38);
    screen.tex.needsUpdate = true;
    if (screen.mesh.material) screen.mesh.material.emissiveIntensity = title ? 0.85 : 0.45;
  }

  faceToward(id, x, y, zone) {
    const p = this.people.get(id);
    if (!p) return 0;
    const indoor = zone && zone !== "hood";
    const tx = indoor ? (x - 320) * 0.016 : mapX(x);
    const tz = indoor ? (y - 360) * 0.016 : mapZ(y);
    return Math.atan2(tx - p.root.position.x, tz - p.root.position.z);
  }

  resize() {
    const w = this.canvas.clientWidth || this.canvas.parentElement.clientWidth;
    const h = this.canvas.clientHeight || this.canvas.parentElement.clientHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / Math.max(1, h);
    this.camera.updateProjectionMatrix();
    this.controls.update();
  }

  render() {
    if (this.highlightUntil && performance.now() > this.highlightUntil) this.clearHighlight();
    this.tickHearts(0.016);
    this.tickConfetti(0.016);
    this.tickSheep(performance.now() / 1000);
    if (this.cinemaScreen) this.drawMovie(performance.now() / 1000);
    this.tickBall();
    this.renderer.render(this.scene, this.camera);
  }
}

export async function renderPreview(canvas, opts) {
  const renderer = canvas._renderer || new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  canvas._renderer = renderer;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(canvas.clientWidth || 160, canvas.clientHeight || 180, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(28, (canvas.clientWidth || 160) / (canvas.clientHeight || 180), 0.1, 20);
  camera.position.set(0.15, 1.15, 4.4);
  camera.lookAt(0, 0.95, 0);
  scene.add(new THREE.HemisphereLight(0xfff1dc, 0x8aa, 1.1));
  const sun = new THREE.DirectionalLight(0xffe2b8, 1.2);
  sun.position.set(2, 4, 3);
  scene.add(sun);
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  await MeshoptDecoder.ready;
  const gltf = await loader.loadAsync(MODEL_ROOT + opts.model + ".glb");
  const root = cloneSkinned(gltf.scene);
  root.traverse((o) => {
    if (!o.isMesh) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    mats.forEach((m) => {
      if (m && m.map) m.map.colorSpace = THREE.SRGBColorSpace;
      if (m && /Outfit_original/i.test(o.name) && opts.tint) {
        m.color = new THREE.Color(0xffffff).lerp(new THREE.Color(opts.tint), 0.5);
      }
      if (opts.look === "tjome" && m) {
        const label = (o.name || "") + " " + (m.name || "");
        if (/Skin_original|m002_body|m002_head/i.test(label)) m.color = new THREE.Color(0xf0c2a0);
        if (/Hair|opacity/i.test(label)) m.color = new THREE.Color(0xc4a06a);
        if (/Outfit_original/i.test(o.name)) m.color = new THREE.Color(0x1e3a5f);
        if (/Shoes/i.test(o.name)) m.color = new THREE.Color(0x6b4226);
      }
      if (opts.look === "norge" && m) {
        if (/Outfit_original/i.test(o.name)) m.color = new THREE.Color(0xba0c2f);
        if (/Shoes/i.test(o.name)) m.color = new THREE.Color(0x1b2430);
      }
    });
  });
  const scale = opts.scale || { x: 1, y: 1, z: 1 };
  root.scale.set(scale.x || 1, scale.y || 1, scale.z || 1);
  scene.add(root);
  const mixer = new THREE.AnimationMixer(root);
  const idle = gltf.animations.find((c) => c.name === "Idle") || gltf.animations[0];
  if (idle) mixer.clipAction(idle).play();
  let alive = true;
  const loop = () => {
    if (!alive || !canvas.isConnected) return;
    mixer.update(0.016);
    root.rotation.y += 0.008;
    renderer.render(scene, camera);
    requestAnimationFrame(loop);
  };
  loop();
  canvas._stopPreview = () => { alive = false; };
}
