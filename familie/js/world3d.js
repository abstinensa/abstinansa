/* SimLiv Familie — 3D neighborhood using the same character models as SimLiv. */
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { clone as cloneSkinned } from "three/addons/utils/SkeletonUtils.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const SCALE = 0.036;
const MODEL_ROOT = "../simliv/assets/characters/";

function mapX(x) { return (x - 500) * SCALE; }
function mapZ(y) { return (y - 390) * SCALE; }
function unmapX(x) { return x / SCALE + 500; }
function unmapY(z) { return z / SCALE + 390; }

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
    g.fillStyle = "#d8c4a0";
    g.fillRect(0, 0, s, s);
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 8; x++) {
        const tone = 196 + ((x * 11 + y * 7) % 24);
        g.fillStyle = "rgb(" + tone + "," + (tone - 22) + "," + (tone - 52) + ")";
        g.fillRect(x * 32 + 1, y * 32 + 1, 30, 30);
      }
    }
  }, 256);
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
  if (slot === "johanne") return "maja";
  if (slot === "einar") return "henrik";
  if (slot === "karoline") return style === "bun" ? "ingrid" : "nora";
  if (slot === "stine") return style === "long" ? "maja" : "ingrid";
  if (style === "long") return "maja";
  if (style === "bun") return "ingrid";
  if (style === "cap") return "oskar";
  return "ingrid";
}

export function lookFor(slot) {
  return slot === "einar" ? "tjome" : "";
}

export function scaleFor(slot) {
  if (slot === "karoline") return { x: 0.86, y: 0.78, z: 0.86 };
  if (slot === "einar") return { x: 1.08, y: 1.06, z: 1.05 };
  if (slot === "sondre") return { x: 1.03, y: 1.05, z: 1.02 };
  if (slot === "johanne") return { x: 0.98, y: 1.0, z: 0.98 };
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
    this.scene.background = new THREE.Color(0xb9d7ea);
    this.scene.fog = new THREE.Fog(0xb9d7ea, 28, 62);
    this.camera = new THREE.PerspectiveCamera(38, 1, 0.1, 120);
    this.camera.position.set(12, 14, 16);
    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.target.set(0, 0.8, 0);
    this.controls.minDistance = 6;
    this.controls.maxDistance = 28;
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
    this.scene.add(new THREE.HemisphereLight(0xfff4e4, 0x7d8f72, 1.05));
    const fill = new THREE.DirectionalLight(0xd7e7f2, 0.35);
    fill.position.set(-8, 10, -6);
    this.scene.add(fill);
    const sun = new THREE.DirectionalLight(0xffe2b8, 1.7);
    sun.position.set(10, 18, 8);
    sun.castShadow = true;
    const shadow = (window.innerWidth || 800) <= 768 ? 1024 : 2048;
    sun.shadow.mapSize.set(shadow, shadow);
    sun.shadow.camera.left = -22;
    sun.shadow.camera.right = 22;
    sun.shadow.camera.top = 22;
    sun.shadow.camera.bottom = -22;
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
    const grass = new THREE.Mesh(
      new THREE.PlaneGeometry(48, 40),
      new THREE.MeshStandardMaterial({ map: grassTex(), roughness: 0.95 })
    );
    grass.rotation.x = -Math.PI / 2;
    grass.receiveShadow = true;
    this.hood.add(grass);

    const pathMat = new THREE.MeshStandardMaterial({ map: pathTex(), roughness: 0.88 });
    const cross = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 28), pathMat);
    cross.rotation.x = -Math.PI / 2;
    cross.position.y = 0.02;
    this.hood.add(cross);
    const road = new THREE.Mesh(new THREE.PlaneGeometry(34, 2.4), pathMat);
    road.rotation.x = -Math.PI / 2;
    road.position.y = 0.025;
    this.hood.add(road);
    this.ground = grass;

    this.addFountain(0, 0);
    [[-16, -8], [16, -9], [-17, 9], [15, 10], [-4, -14], [5, 14], [-8, 2], [8, -2]].forEach((p, i) => {
      this.hood.add(this.makeTree(p[0], p[1], 0.9 + (i % 3) * 0.12));
    });
    [[-6, -3], [6, 3], [-3, 5], [4, -5]].forEach((p) => this.hood.add(this.makeLamp(p[0], p[1])));
    this.hood.add(this.makeBench(-3.2, 2.4, 0.4));
    this.hood.add(this.makeBench(3.4, -2.2, -2.4));
    this.addFlowers(-5.5, 1.2, 0xe27aa3, "garden");
    this.addFlowers(5.2, -1.4, 0xf0d36a, "garden");
    this.addFlowers(-2.2, -4.6, 0xffffff, "garden");

    this.hood.add(this.makeVilla(mapX(155), mapZ(185), "stine", 0x3f4a46, 0x3d7a5a));
    this.hood.add(this.makeVilla(mapX(500), mapZ(132), "einar", 0x2f4d6e, 0x3a5f9a));
    this.hood.add(this.makeCastle(mapX(850), mapZ(195)));
    this.hood.add(this.makeWoodHouse(mapX(155), mapZ(595)));
    this.hood.add(this.makeBank(mapX(850), mapZ(605)));
    this.pet = null;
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
      new THREE.MeshStandardMaterial({ color: 0x7ec8e3, transparent: true, opacity: 0.78, roughness: 0.15, metalness: 0.2 })
    );
    water.position.set(0, 0.4, 0);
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
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.72 * s, 12, 10), mat(leafColor));
    leaf.position.y = 1.85 * s;
    leaf.castShadow = true;
    g.add(leaf);
    const leaf2 = new THREE.Mesh(new THREE.SphereGeometry(0.48 * s, 10, 8), mat(birch ? 0x9bc47a : 0x3d8a58));
    leaf2.position.set(0.32 * s, 1.62 * s, 0.08);
    leaf2.castShadow = true;
    g.add(leaf2);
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
      new THREE.SphereGeometry(0.16, 12, 10),
      new THREE.MeshStandardMaterial({ color: 0xfff1c2, emissive: 0xffd27a, emissiveIntensity: 0.8 })
    );
    lamp.position.y = 2.45;
    g.add(lamp);
    const light = new THREE.PointLight(0xffe2a8, 0.55, 7);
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
    return g;
  }

  addFlowers(x, z, color, pickType) {
    const g = new THREE.Group();
    for (let i = 0; i < 7; i++) {
      const bloom = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), mat(color));
      bloom.position.set((i % 4) * 0.22, 0.12, Math.floor(i / 4) * 0.22);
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
    const einar = house === "einar";
    const g = new THREE.Group();
    const floor = box(7.4, 0.12, 5.6, einar ? 0xcbb892 : 0xe4d2b0);
    floor.position.y = 0.06;
    g.add(floor);
    const plaster = einar ? 0x3a4148 : 0xf6f1e8;
    const timber = einar ? 0x2c333a : 0xd7b48a;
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
    const roof = box(8.4, 0.14, 6.6, roofColor || (einar ? 0x242a30 : 0x3a332c));
    roof.position.set(0.35, 3.28, -0.15);
    roof.rotation.x = einar ? -0.16 : -0.06;
    g.add(roof);
    if (einar) {
      const ridge = box(8.2, 0.1, 0.18, 0x1b2024);
      ridge.position.set(0, 3.55, -0.2);
      g.add(ridge);
    }
    const deck = this.makeDeck(4.2, 1.8, einar ? 0xb08968 : 0xc4a574);
    deck.position.set(0.2, 0, 3.5);
    g.add(deck);
    this.addHomeSet(g, house || "stine", sofaColor || 0x3d7a5a, 0xf4efe6);
    const lamp = this.pendant();
    lamp.position.set(-0.4, 0, -0.2);
    g.add(lamp);
    const door = box(1.05, 2.15, 0.1, einar ? 0xc4a574 : 0x8a5a32);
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
    const floorColor = kind === "castle" ? 0xf3c6d6 : kind === "bank" ? 0xe8e0d2 : houseId === "einar" ? 0xcbb892 : 0xd7b48a;
    const wallColor = kind === "castle" ? 0xffe4ef : kind === "bank" ? 0xf3eee4 : houseId === "einar" ? 0xe8edf1 : 0xf7f3ec;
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
    if (kind === "bank") {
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
    } else {
      const house = houseId || (kind === "castle" ? "karoline" : "home");
      const sofaColor = kind === "castle" ? 0xe8b7c8 : houseId === "einar" ? 0x4d5966 : 0xe7d7c3;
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

  makeSofa(color) {
    const g = new THREE.Group();
    const fabric = color || 0xe7dcc8;
    [[-0.85, -0.32], [0.85, -0.32], [-0.85, 0.32], [0.85, 0.32]].forEach((p) => {
      const leg = cyl(0.035, 0.025, 0.22, 0xc4a574, 8);
      leg.position.set(p[0], 0.11, p[1]);
      g.add(leg);
    });
    const seat = box(2.15, 0.22, 0.92, fabric);
    seat.position.y = 0.34;
    g.add(seat);
    const cushion = box(0.95, 0.12, 0.78, 0xf3eadc);
    cushion.position.set(-0.48, 0.48, 0.02);
    g.add(cushion);
    const cushion2 = cushion.clone();
    cushion2.position.x = 0.48;
    g.add(cushion2);
    const back = box(2.15, 0.52, 0.18, fabric);
    back.position.set(0, 0.68, -0.4);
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
      const slat = box(0.04, 2.2, 0.07, houseId === "einar" ? 0xc4a574 : 0xd7b48a);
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
    const pendant2 = this.pendant();
    pendant2.position.set(-2.1, 0.2, -0.4);
    this.room.add(pendant2);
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
    this.scene.fog = indoor ? null : new THREE.Fog(0xb9d7ea, 28, 62);
    this.scene.background = new THREE.Color(indoor ? 0xf3efe6 : 0xb9d7ea);
    if (indoor) this.buildInterior(kind, items, zone);
    else this.ground = this.hood.children[0];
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
    if (!pick || pick.type === "sim" || pick.type === "arve" || pick.type === "baby" || pick.type === "toddler" || pick.type === "dog") return;
    const found = this.pickables.find((mesh) => mesh.userData && mesh.userData.pick && mesh.userData.pick.type === pick.type && (mesh.userData.pick.id === pick.id || mesh.userData.pick.house === pick.house));
    if (!found) return;
    let node = found;
    while (node) {
      if (node.userData && node.userData.pick && (node.userData.pick.type === "sim" || node.userData.pick.type === "arve" || node.userData.pick.type === "baby" || node.userData.pick.type === "toddler" || node.userData.pick.type === "dog")) return;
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

  follow(x, y, zone) {
    const indoor = zone && zone !== "hood";
    const tx = indoor ? 0.7 : mapX(x);
    const tz = indoor ? -0.35 : mapZ(y);
    const dist = indoor ? (zone === "bank" ? 12.8 : 16.8) : 13.5;
    const height = indoor ? (zone === "bank" ? 10.4 : 13.2) : 11.2;
    const holdCam = this.userCam || (this.userCamUntil && this.userCamUntil > performance.now());
    if (!holdCam) this.controls.target.lerp(new THREE.Vector3(tx, indoor ? 1.0 : 0.9, tz), 0.1);
    if (!holdCam && (!this.controls.state || this.controls.state === -1)) {
      const desired = new THREE.Vector3(tx + dist * 0.62, height, tz + dist * 0.78);
      this.camera.position.lerp(desired, this.snapCam ? 1 : 0.08);
      this.snapCam = false;
    }
    this.controls.minDistance = indoor ? 7 : 8;
    this.controls.maxDistance = indoor ? 20 : 26;
    this.controls.minPolarAngle = THREE.MathUtils.degToRad(25);
    this.controls.maxPolarAngle = THREE.MathUtils.degToRad(65);
    this.controls.update();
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
      this.applyPose(person, moving ? null : p.pose, p.poseSide || 0);
      this.setBelly(person, p.preg || 0);
      this.setWedding(person, p.wedding || null);
      if (p.pose === "lie" && !moving) {
        person.root.position.y = 0.48;
        person.root.rotation.x = -Math.PI / 2;
      } else if (p.pose === "sit" && !moving) person.root.position.y = 0;
      else if (p.pose === "dance" && !moving) person.root.position.y = Math.abs(Math.sin(performance.now() / 140)) * 0.08;
      else person.root.position.y = 0;
    });
    Array.from(this.people.keys()).forEach((id) => {
      if (id !== "arve" && !seen.has(id)) this.removePerson(id);
    });
  }

  makeDog() {
    const g = new THREE.Group();
    const fur = 0xc48a4a;
    const body = box(0.55, 0.28, 0.28, fur);
    body.position.y = 0.28;
    g.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), mat(fur));
    head.position.set(0.32, 0.38, 0);
    g.add(head);
    const earL = box(0.06, 0.14, 0.05, 0x8a5a32);
    earL.position.set(0.28, 0.52, 0.08);
    g.add(earL);
    const earR = earL.clone();
    earR.position.z = -0.08;
    g.add(earR);
    const tail = box(0.22, 0.05, 0.05, fur);
    tail.position.set(-0.34, 0.36, 0);
    g.add(tail);
    [[-0.16, 0.1], [0.16, 0.1], [-0.16, -0.1], [0.16, -0.1]].forEach((p) => {
      const leg = box(0.07, 0.2, 0.07, 0x8a5a32);
      leg.position.set(p[0], 0.1, p[1]);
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
    if (!kind || this.mode !== "room") return;
    const mesh = this.makeDecor(kind);
    mesh.traverse((o) => {
      if (!o.isMesh || !o.material) return;
      o.material = o.material.clone();
      o.material.transparent = true;
      o.material.opacity = 0.5;
      o.material.depthWrite = false;
    });
    mesh.position.set((x - 320) * 0.016, kind === "rug" ? 0.035 : 0.01, (y - 360) * 0.016);
    mesh.rotation.y = rot || 0;
    this.room.add(mesh);
    this.ghost = mesh;
  }

  clearGhost() {
    if (!this.ghost) return;
    this.room.remove(this.ghost);
    this.ghost = null;
  }

  makeStroller(baby) {
    const g = new THREE.Group();
    const frame = 0x3f4a52;
    const cloth = baby.gender === "girl" ? 0xf4c6d4 : 0xc9dced;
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
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 12), mat(0xf3d2b3));
    head.position.set(0.28, 0.82, 0);
    g.add(head);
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
    if (!baby || baby.stage === "toddler") {
      if (this.nursery) {
        this.scene.remove(this.nursery);
        this.pickables = this.pickables.filter((mesh) => mesh !== this.nursery);
        this.nursery = null;
      }
      return;
    }
    if (!this.nursery || this.nursery.userData.babyId !== baby.id) {
      if (this.nursery) {
        this.scene.remove(this.nursery);
        this.pickables = this.pickables.filter((mesh) => mesh !== this.nursery);
      }
      const g = this.makeStroller(baby);
      g.userData.babyId = baby.id;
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
    const skin = 0xf3d2b3;
    const cloth = baby.gender === "girl" ? 0xe27aa3 : 0x3a5f9a;
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), mat(cloth));
    body.scale.set(0.9, 1.15, 0.75);
    body.position.y = 0.38;
    g.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), mat(skin));
    head.position.y = 0.64;
    g.add(head);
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
    const shirt = this.readShirtMaterial(root);
    if (shirt && shirt.color) return shirt.color.getHex();
    return tint ? new THREE.Color(tint).getHex() : 0xcfc6b8;
  }

  shirtColor(person) {
    const live = this.readShirtHex(person.root, null);
    if (live != null) return live;
    if (person.shirtHex != null) return person.shirtHex;
    return 0xcfc6b8;
  }

  setBelly(person, trimester) {
    if (!person) return;
    const shirtHex = this.shirtColor(person);
    if (!person.belly) {
      const belly = new THREE.Mesh(
        new THREE.SphereGeometry(0.15, 20, 16),
        new THREE.MeshStandardMaterial({ color: shirtHex, roughness: 0.62, metalness: 0.02 })
      );
      belly.castShadow = true;
      belly.name = "gravidmage";
      person.root.add(belly);
      person.belly = belly;
    }
    if (person.belly.parent !== person.root) person.root.add(person.belly);
    if (person.belly.material) {
      person.belly.material.map = null;
      if (person.belly.material.color) person.belly.material.color.setHex(shirtHex);
    }
    const t = Math.max(0, Math.min(3, trimester || 0));
    person.belly.visible = t > 0 && !person.weddingKind;
    const s = t === 1 ? 1.22 : t === 2 ? 1.5 : 1.82;
    person.belly.scale.set(s * 1.18, s * 0.98, s * 1.22);
    person.root.updateMatrixWorld(true);
    const spine = findBone(person.root, "mixamorig:Spine") || findBone(person.root, "mixamorig:Spine1");
    const spine1 = findBone(person.root, "mixamorig:Spine1") || spine;
    const stomach = new THREE.Vector3();
    if (spine && spine1) {
      const a = new THREE.Vector3();
      const b = new THREE.Vector3();
      spine.getWorldPosition(a);
      spine1.getWorldPosition(b);
      stomach.copy(a).lerp(b, 0.42);
    } else {
      stomach.set(0, 1.08, 0);
      person.root.localToWorld(stomach);
    }
    const forward = new THREE.Vector3(0, 0, 1).applyQuaternion(person.root.getWorldQuaternion(new THREE.Quaternion()));
    stomach.addScaledVector(forward, 0.13 + t * 0.025);
    person.root.worldToLocal(stomach);
    person.belly.position.copy(stomach);
    person.belly.quaternion.identity();
  }

  makeWeddingOutfit(kind) {
    const g = new THREE.Group();
    g.name = "wedding-outfit";
    if (kind === "dress") {
      const bodice = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.36, 16), mat(0xfffdf8, { roughness: 0.42 }));
      bodice.position.y = 1.14;
      g.add(bodice);
      const skirt = new THREE.Mesh(new THREE.ConeGeometry(0.52, 1.02, 22, 1, true), mat(0xfffaf4, { roughness: 0.48, side: THREE.DoubleSide }));
      skirt.position.y = 0.54;
      g.add(skirt);
      const hem = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.028, 8, 24), mat(0xf7f1e6));
      hem.rotation.x = Math.PI / 2;
      hem.position.y = 0.06;
      g.add(hem);
      const veil = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.48, 12, 1, true), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.62, roughness: 0.28, side: THREE.DoubleSide }));
      veil.position.set(0, 1.58, -0.1);
      g.add(veil);
      const flower = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), mat(0xf4c6d4));
      flower.position.set(0.12, 1.7, 0.05);
      g.add(flower);
    } else {
      const jacket = box(0.46, 0.54, 0.28, 0x14171c);
      jacket.position.y = 1.14;
      g.add(jacket);
      const shirt = box(0.18, 0.36, 0.045, 0xfffdf8);
      shirt.position.set(0, 1.16, 0.15);
      g.add(shirt);
      const bow = box(0.14, 0.055, 0.045, 0x111318);
      bow.position.set(0, 1.34, 0.17);
      g.add(bow);
      const leftLeg = cyl(0.08, 0.075, 0.78, 0x14171c, 10);
      leftLeg.position.set(-0.1, 0.42, 0);
      g.add(leftLeg);
      const rightLeg = cyl(0.08, 0.075, 0.78, 0x14171c, 10);
      rightLeg.position.set(0.1, 0.42, 0);
      g.add(rightLeg);
    }
    return g;
  }

  clearWeddingClothes(person) {
    (person.weddingClothes || []).forEach((entry) => {
      if (entry.mesh) entry.mesh.material = entry.material;
    });
    person.weddingClothes = null;
  }

  dressWeddingClothes(person, kind) {
    if (person.weddingClothes) return;
    person.weddingClothes = [];
    person.root.traverse((o) => {
      if (!o.isMesh || !o.material || o === person.belly) return;
      if (person.wedding && (o === person.wedding || o.parent === person.wedding)) return;
      const label = (o.name || "") + " " + ((o.material && o.material.name) || "");
      if (!/Outfit|Shirt|Top|Dress|Cloth|Bottom|Pants|Shoe|Suit/i.test(label)) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      person.weddingClothes.push({ mesh: o, material: o.material });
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
    if (person.wedding) person.wedding.position.set(0, 0, 0.02);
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
    }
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
