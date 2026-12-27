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

export function scaleFor(slot) {
  if (slot === "karoline") return { x: 0.86, y: 0.78, z: 0.86 };
  if (slot === "einar") return { x: 1.04, y: 1.06, z: 1.03 };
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
    this.controls.maxDistance = 34;
    this.controls.maxPolarAngle = Math.PI * 0.46;
    this.controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };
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
    this.scene.add(new THREE.HemisphereLight(0xfff1dc, 0x6d8a62, 0.95));
    const sun = new THREE.DirectionalLight(0xffe2b8, 1.55);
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
    const trunk = cyl(0.12 * s, 0.16 * s, 1.1 * s, 0x7a5230, 8);
    trunk.position.y = 0.55 * s;
    g.add(trunk);
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.85 * s, 12, 10), mat(0x2f8f5b));
    leaf.position.y = 1.45 * s;
    leaf.castShadow = true;
    g.add(leaf);
    const leaf2 = new THREE.Mesh(new THREE.SphereGeometry(0.55 * s, 10, 8), mat(0x3dcc6e));
    leaf2.position.set(0.35 * s, 1.25 * s, 0.1);
    leaf2.castShadow = true;
    g.add(leaf2);
    g.position.set(x, 0, z);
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

  makeShower() {
    const g = new THREE.Group();
    const stall = box(1.05, 1.7, 1.05, 0xd7eef5, { transparent: true, opacity: 0.55 });
    stall.position.y = 0.85;
    g.add(stall);
    const tray = box(1.1, 0.08, 1.1, 0xf4f7f8);
    tray.position.y = 0.04;
    g.add(tray);
    const sink = box(0.55, 0.7, 0.38, 0xf7f4ee);
    sink.position.set(-0.85, 0.35, 0);
    g.add(sink);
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
    const g = new THREE.Group();
    const floor = box(7.2, 0.12, 5.4, 0xe8d3b0);
    floor.position.y = 0.06;
    g.add(floor);
    this.cutawayWalls(g, 7.2, 5.4, 3.0, 0xf3efe6);
    const roof = box(7.6, 0.16, 5.8, roofColor || 0x3f4a46);
    roof.position.set(0, 3.15, -0.4);
    roof.rotation.x = -0.08;
    g.add(roof);
    this.addHomeSet(g, house || "stine", sofaColor || 0x3d7a5a, 0xf4efe6);
    const door = box(1.1, 2.0, 0.1, house === "einar" ? 0x2f4d6e : 0x8a5a32);
    door.position.set(0, 1.0, 2.7);
    this.markPick(door, { type: "door", house: house || "stine" });
    g.add(door);
    g.position.set(x, 0, z);
    return g;
  }

  makeCastle(x, z) {
    const g = new THREE.Group();
    const floor = box(7.4, 0.12, 5.6, 0xf7c9db);
    floor.position.y = 0.06;
    g.add(floor);
    this.cutawayWalls(g, 7.4, 5.6, 3.2, 0xf7c6d8);
    [[-3.2, -2.2], [3.2, -2.2]].forEach((p) => {
      const turret = cyl(0.7, 0.78, 4.4, 0xf4b6cf, 12);
      turret.position.set(p[0], 2.2, p[1]);
      g.add(turret);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.95, 1.3, 12), mat(0xe27aa3));
      cone.position.set(p[0], 5.05, p[1]);
      cone.castShadow = true;
      g.add(cone);
      const finial = cyl(0.05, 0.05, 0.4, 0xe0c36a, 8);
      finial.position.set(p[0], 5.85, p[1]);
      g.add(finial);
    });
    this.addHomeSet(g, "karoline", 0xe27aa3, 0xfff4f8);
    const door = box(1.3, 2.2, 0.12, 0xc45380);
    door.position.set(0, 1.1, 2.8);
    this.markPick(door, { type: "door", house: "karoline" });
    g.add(door);
    g.position.set(x, 0, z);
    return g;
  }

  makeWoodHouse(x, z) {
    const g = new THREE.Group();
    const floor = box(7.0, 0.12, 5.2, 0xd9c09a);
    floor.position.y = 0.06;
    g.add(floor);
    this.cutawayWalls(g, 7.0, 5.2, 2.7, 0xe7c9a0);
    const roofL = box(4.0, 0.14, 5.6, 0x8a4b32);
    roofL.position.set(-1.4, 3.05, -0.3);
    roofL.rotation.z = 0.42;
    g.add(roofL);
    const chimney = box(0.5, 1.2, 0.5, 0x8d6a58);
    chimney.position.set(2.2, 3.4, -1.2);
    g.add(chimney);
    this.addHomeSet(g, "sondre", 0x8a5a32, 0xf3ead7);
    const door = box(1.05, 2.0, 0.1, 0x6a4324);
    door.position.set(0, 1.0, 2.6);
    this.markPick(door, { type: "door", house: "sondre" });
    g.add(door);
    g.position.set(x, 0, z);
    return g;
  }

  makeBank(x, z) {
    const g = new THREE.Group();
    const floor = box(7.4, 0.12, 5.4, 0xe7efe9);
    floor.position.y = 0.06;
    g.add(floor);
    this.cutawayWalls(g, 7.4, 5.4, 3.1, 0xf4f1ea);
    [-2.4, 2.4].forEach((px) => {
      const col = cyl(0.22, 0.24, 2.8, 0xf7f4ee, 12);
      col.position.set(px, 1.4, 2.7);
      g.add(col);
    });
    const counter = box(3.2, 1.0, 0.7, 0x8a5a32);
    counter.position.set(0, 0.5, -1.4);
    this.markPick(counter, { type: "arve", house: "bank" });
    g.add(counter);
    const door = box(1.3, 2.1, 0.1, 0x1aa38a);
    door.position.set(0, 1.05, 2.7);
    this.markPick(door, { type: "door", house: "bank" });
    g.add(door);
    g.position.set(x, 0, z);
    return g;
  }

  buildInterior(kind, items) {
    this.pickables = this.pickables.filter((mesh) => {
      let p = mesh;
      while (p) {
        if (p === this.hood) return true;
        p = p.parent;
      }
      return false;
    });
    while (this.room.children.length) this.room.remove(this.room.children[0]);
    const floorColor = kind === "castle" ? 0xf3c6d6 : kind === "bank" ? 0xe7efe9 : 0xd7b48a;
    const wallColor = kind === "castle" ? 0xffe4ef : kind === "bank" ? 0xf7f4ee : 0xf6f0e6;
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(12, 12),
      new THREE.MeshStandardMaterial({ map: kind === "bank" ? null : woodTex(), color: floorColor, roughness: 0.7 })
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
    const right = box(0.18, 3.4, 12, wallColor);
    right.position.set(5.9, 1.7, 0);
    this.room.add(right);
    const trim = box(12, 0.12, 0.22, kind === "castle" ? 0xe27aa3 : 0xc4a574);
    trim.position.set(0, 3.3, -5.85);
    this.room.add(trim);
    const window = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, 1.4, 0.06),
      new THREE.MeshStandardMaterial({ color: 0xcfeaf5, transparent: true, opacity: 0.7 })
    );
    window.position.set(-3.2, 2.0, -5.78);
    this.room.add(window);
    const window2 = window.clone();
    window2.position.x = 3.2;
    this.room.add(window2);
    const art = box(1.1, 0.8, 0.05, 0xffffff);
    art.position.set(0, 2.15, -5.78);
    this.room.add(art);
    if (kind === "bank") {
      const counter = box(3.4, 1.05, 0.8, 0x8a5a32);
      counter.position.set(0, 0.52, -1.2);
      this.markPick(counter, { type: "arve", house: "bank" });
      this.room.add(counter);
      const top = box(3.6, 0.08, 0.95, 0xc4922a);
      top.position.set(0, 1.08, -2.3);
      this.room.add(top);
    } else {
      const house = kind === "castle" ? "karoline" : "home";
      const sofa = this.makeSofa(kind === "castle" ? 0xe27aa3 : 0xc45c6a);
      sofa.position.set(-2.2, 0, 0.4);
      this.markPick(sofa, { type: "sofa", house: house });
      this.room.add(sofa);
      const tv = this.makeTv();
      tv.position.set(-2.2, 0, -1.7);
      this.markPick(tv, { type: "tv", house: house });
      this.room.add(tv);
      const bed = box(1.8, 0.4, 2.2, 0xf7f1e8);
      bed.position.set(3.2, 0.28, -2.6);
      this.markPick(bed, { type: "bed", house: house });
      this.room.add(bed);
      const fridge = box(0.7, 1.6, 0.7, 0xdfe7ea);
      fridge.position.set(-4.2, 0.8, -3.4);
      this.markPick(fridge, { type: "fridge", house: house });
      this.room.add(fridge);
      const shower = this.makeShower();
      shower.position.set(4.2, 0, 2.4);
      this.markPick(shower, { type: "shower", house: house });
      this.room.add(shower);
      const stereo = this.makeStereo();
      stereo.position.set(1.6, 0, 2.6);
      this.markPick(stereo, { type: "stereo", house: house });
      this.room.add(stereo);
      const table = box(1.4, 0.42, 0.8, 0x8a5a32);
      table.position.set(0.2, 0.21, 0.6);
      this.room.add(table);
      const lamp = this.makeFloorLamp();
      lamp.position.set(3.4, 0, -2.4);
      this.room.add(lamp);
      const plant = this.makePlant();
      plant.position.set(-3.8, 0, -3.2);
      this.room.add(plant);
    }
    (items || []).forEach((item) => {
      const mesh = this.makeDecor(item.kind);
      mesh.position.set((item.x - 320) * 0.016, 0, (item.y - 360) * 0.016);
      this.room.add(mesh);
    });
  }

  makeSofa(color) {
    const g = new THREE.Group();
    const seat = box(2.1, 0.38, 0.9, color);
    seat.position.y = 0.28;
    g.add(seat);
    const back = box(2.1, 0.55, 0.18, color);
    back.position.set(0, 0.62, -0.36);
    g.add(back);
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
    if (kind === "rug") {
      const rug = new THREE.Mesh(new THREE.CircleGeometry(0.9, 20), mat(0xe27aa3, { roughness: 0.9 }));
      rug.rotation.x = -Math.PI / 2;
      rug.position.y = 0.02;
      return rug;
    }
    if (kind === "table") {
      const t = box(1.2, 0.4, 0.7, 0x8a5a32);
      t.position.y = 0.2;
      return t;
    }
    if (kind === "painting") {
      const p = box(0.8, 0.6, 0.05, 0xf7f1e4);
      p.position.y = 1.6;
      return p;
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

  prepareCharacter(root, tint) {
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
          m.color = new THREE.Color(0xffffff).lerp(new THREE.Color(tint), 0.5);
        }
      });
    });
  }

  async spawnPerson(opts) {
    if (this.people.has(opts.id)) this.removePerson(opts.id);
    const gltf = await this.loadModel(opts.model);
    const root = cloneSkinned(gltf.scene);
    this.prepareCharacter(root, opts.tint);
    const mixer = new THREE.AnimationMixer(root);
    const actions = {};
    gltf.animations.forEach((clip) => { actions[clip.name] = mixer.clipAction(clip); });
    const person = { id: opts.id, root, mixer, actions, move: "Idle" };
    const scale = opts.scale || { x: 1, y: 1, z: 1 };
    root.scale.set(scale.x || 1, scale.y || 1, scale.z || 1);
    this.scene.add(root);
    this.playMove(person, "Idle", 0);
    mixer.update(0);
    this.people.set(opts.id, person);
    root.userData.pick = { type: opts.id === "arve" ? "arve" : "sim", id: opts.id };
    root.traverse((o) => { o.userData.pick = root.userData.pick; });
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
    if (indoor) this.buildInterior(kind, items);
    else this.ground = this.hood.children[0];
    this.snapCam = true;
  }

  hitPick(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    this.pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const roots = this.pickables.concat(Array.from(this.people.values()).map((p) => p.root));
    if (this.pet) roots.push(this.pet.root);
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
    const indoor = zone && zone !== "hood";
    const v = new THREE.Vector3(
      indoor ? (x - 320) * 0.016 : mapX(x),
      1.85,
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
    const tx = indoor ? (x - 320) * 0.016 : mapX(x);
    const tz = indoor ? (y - 360) * 0.016 : mapZ(y);
    const dist = indoor ? (zone === "bank" ? 10.4 : 9.6) : 13.5;
    const height = indoor ? (zone === "bank" ? 8.6 : 8.2) : 11.2;
    this.controls.target.lerp(new THREE.Vector3(tx, indoor ? 1.0 : 0.9, tz), 0.1);
    if (!this.controls.state || this.controls.state === -1) {
      const desired = new THREE.Vector3(tx + dist * 0.62, height, tz + dist * 0.78);
      this.camera.position.lerp(desired, this.snapCam ? 1 : 0.08);
      this.snapCam = false;
    }
    this.controls.update();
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

  setNursery(baby) {
    if (this.nursery) {
      this.scene.remove(this.nursery);
      this.nursery = null;
    }
    if (!baby) return;
    const g = new THREE.Group();
    const crib = box(0.9, 0.35, 0.55, 0xf4efe6);
    crib.position.y = 0.22;
    g.add(crib);
    const babyMesh = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), mat(0xf3d2b3));
    babyMesh.position.set(0, 0.42, 0);
    g.add(babyMesh);
    g.position.set(2.4, 0, 1.6);
    this.room.add(g);
    this.nursery = g;
  }

  tickFountain(t) {
    this.fountainBits.forEach((drop) => {
      const a = t * 2.2 + drop.userData.phase * Math.PI * 2;
      drop.position.set(Math.cos(a) * 0.28, 1.45 + Math.abs(Math.sin(a * 1.4)) * 0.45, Math.sin(a) * 0.28);
    });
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
