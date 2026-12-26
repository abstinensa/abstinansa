(function () {
  "use strict";

  var SAVE_KEY = "simliv-save-v1";
  var TILE_W = 64;
  var TILE_H = 32;
  var GRID_W = 14;
  var GRID_H = 14;

  var NEED_KEYS = ["hunger", "energy", "social", "fun", "hygiene", "bladder"];
  var NEED_LABELS = {
    hunger: "Sult",
    energy: "Energi",
    social: "Sosialt",
    fun: "Moro",
    hygiene: "Hygiene",
    bladder: "Blære"
  };
  var NEED_THOUGHTS = {
    hunger: "Jeg er skikkelig sulten…",
    energy: "Jeg må sove snart…",
    social: "Jeg savner noen å snakke med.",
    fun: "Jeg kjeder meg.",
    hygiene: "Jeg burde dusje.",
    bladder: "Jeg må på do!"
  };

  var TRAITS = [
    { id: "ambitious", name: "Ambisiøs", blurb: "Jobber hardere og tjener mer, men blir fortere sliten." },
    { id: "social", name: "Sosial", blurb: "Elsker selskap. Sosiale handlinger gir mer glede." },
    { id: "creative", name: "Kreativ", blurb: "Lesing, kunst og musikk fyller moro-baren ekstra." },
    { id: "foodie", name: "Matglad", blurb: "Mat smaker bedre og metter mer." },
    { id: "tidy", name: "Ryddig", blurb: "Hygiene synker saktere, og huset føles mer komfortabelt." }
  ];

  var HAIR_STYLES = [
    { id: "short", name: "Kort" },
    { id: "bob", name: "Bob" },
    { id: "long", name: "Langt" },
    { id: "bun", name: "Knute" }
  ];
  var HAIR_COLORS = ["#2b2118", "#6b3a1f", "#c9a227", "#d9d2c5", "#8b3a3a", "#3a4a8b"];
  var OUTFITS = ["#3d7a5a", "#c45c4a", "#3a5f9a", "#c9a227", "#6b4a8b", "#d4784a"];
  var SKINS = ["#f3d2b5", "#e0b089", "#c68642", "#8d5524", "#f6e0c8"];

  var ROOMS = [
    { id: "kitchen", name: "Kjøkken", x: 0, y: 0, w: 6, h: 6, floor: "#e6c9a0", floor2: "#d4b48a" },
    { id: "living", name: "Stue", x: 6, y: 0, w: 8, h: 6, floor: "#c9a36e", floor2: "#b8925c" },
    { id: "bath", name: "Bad", x: 0, y: 6, w: 4, h: 4, floor: "#b7d4d8", floor2: "#a3c4c8" },
    { id: "bedroom", name: "Soverom", x: 4, y: 6, w: 5, h: 4, floor: "#d4b4c4", floor2: "#c4a0b4" },
    { id: "office", name: "Kontor", x: 9, y: 6, w: 5, h: 4, floor: "#c8c2ae", floor2: "#b8b29e" },
    { id: "garden", name: "Hage", x: 0, y: 10, w: 14, h: 4, floor: "#6eae68", floor2: "#5e9a58" }
  ];

  var DOORS = {};
  function markDoor(x1, y1, x2, y2) {
    DOORS[x1 + "," + y1 + ">" + x2 + "," + y2] = true;
    DOORS[x2 + "," + y2 + ">" + x1 + "," + y1] = true;
  }
  markDoor(5, 2, 6, 2); markDoor(5, 3, 6, 3);
  markDoor(1, 5, 1, 6); markDoor(2, 5, 2, 6);
  markDoor(6, 5, 6, 6); markDoor(7, 5, 7, 6);
  markDoor(10, 5, 10, 6); markDoor(11, 5, 11, 6);
  markDoor(3, 7, 4, 7); markDoor(3, 8, 4, 8);
  markDoor(8, 7, 9, 7); markDoor(8, 8, 9, 8);
  markDoor(1, 9, 1, 10); markDoor(2, 9, 2, 10);
  markDoor(6, 9, 6, 10);
  markDoor(11, 9, 11, 10);

  var CATALOG = {
    fridge: { name: "Kjøleskap", icon: "🧊", price: 0, w: 1, h: 1, color: "#dfe8ee", accent: "#8aa0b0", height: 28, comfort: 1, room: "kitchen" },
    stove: { name: "Komfyr", icon: "🍳", price: 0, w: 1, h: 1, color: "#4a4e55", accent: "#c45c4a", height: 18, comfort: 1, room: "kitchen" },
    coffee: { name: "Kaffemaskin", icon: "☕", price: 0, w: 1, h: 1, color: "#3a3330", accent: "#c9a227", height: 14, comfort: 1, room: "kitchen" },
    espresso: { name: "Espressomaskin", icon: "☕", price: 450, w: 1, h: 1, color: "#2a2420", accent: "#e8c36a", height: 16, comfort: 3, room: "kitchen" },
    bed: { name: "Seng", icon: "🛏️", price: 0, w: 2, h: 2, color: "#d8c4b0", accent: "#6b8f71", height: 12, comfort: 2, room: "bedroom" },
    betterbed: { name: "Bedre seng", icon: "🛏️", price: 800, w: 2, h: 2, color: "#efe4d4", accent: "#3d7a5a", height: 14, comfort: 6, room: "bedroom" },
    shower: { name: "Dusj", icon: "🚿", price: 0, w: 1, h: 1, color: "#cfe4ea", accent: "#5aa0b8", height: 30, comfort: 2, room: "bath" },
    toilet: { name: "Toalett", icon: "🚽", price: 0, w: 1, h: 1, color: "#eef2f4", accent: "#9ab0b8", height: 12, comfort: 1, room: "bath" },
    sink: { name: "Vask", icon: "🚰", price: 0, w: 1, h: 1, color: "#e8eef0", accent: "#7aa0b0", height: 14, comfort: 1, room: "bath" },
    hottub: { name: "Boblebad", icon: "🛁", price: 1500, w: 2, h: 2, color: "#7ec8d4", accent: "#e8f6f8", height: 12, comfort: 8, room: "bath" },
    sofa: { name: "Sofa", icon: "🛋️", price: 0, w: 2, h: 1, color: "#6b8f71", accent: "#d8c4b0", height: 14, comfort: 3, room: "living" },
    designsofa: { name: "Designsofa", icon: "🛋️", price: 650, w: 2, h: 1, color: "#c45c4a", accent: "#f0e0d0", height: 15, comfort: 7, room: "living" },
    tv: { name: "TV", icon: "📺", price: 0, w: 1, h: 1, color: "#2a2e32", accent: "#4aa0d0", height: 20, comfort: 2, room: "living" },
    bigtv: { name: "Stor TV", icon: "📺", price: 900, w: 2, h: 1, color: "#1a1e22", accent: "#6ec8f0", height: 24, comfort: 5, room: "living" },
    bookshelf: { name: "Bokhylle", icon: "📚", price: 220, w: 1, h: 1, color: "#8b5a32", accent: "#c9a227", height: 26, comfort: 3, room: "living" },
    desk: { name: "Skrivebord", icon: "🪑", price: 0, w: 1, h: 1, color: "#a07848", accent: "#d8c4b0", height: 12, comfort: 1, room: "office" },
    pc: { name: "PC", icon: "💻", price: 0, w: 1, h: 1, color: "#3a4048", accent: "#6ec8f0", height: 16, comfort: 2, room: "office" },
    gamingpc: { name: "Gaming-PC", icon: "🖥️", price: 1200, w: 1, h: 1, color: "#1a1e28", accent: "#c45cff", height: 18, comfort: 5, room: "office" },
    plant: { name: "Plante", icon: "🪴", price: 80, w: 1, h: 1, color: "#3d7a3a", accent: "#8b5a32", height: 18, comfort: 2, room: "garden" },
    grill: { name: "Utegrill", icon: "🔥", price: 0, w: 1, h: 1, color: "#3a3330", accent: "#e07040", height: 16, comfort: 2, room: "garden" },
    art: { name: "Kunst", icon: "🖼️", price: 200, w: 1, h: 1, color: "#d8c4b0", accent: "#c45c4a", height: 22, comfort: 4, room: "living" }
  };

  var BUY_LIST = ["betterbed", "espresso", "bigtv", "gamingpc", "designsofa", "hottub", "bookshelf", "plant", "art"];

  var ACTIONS = {
    fridge: [
      { id: "snack", name: "Ta en matbit", icon: "🥪", mins: 20, needs: { hunger: 28, fun: 4 }, skill: "cooking", xp: 4 },
      { id: "cook", name: "Lag mat", icon: "🍲", mins: 45, needs: { hunger: 55, fun: 8 }, skill: "cooking", xp: 12 }
    ],
    stove: [
      { id: "cook", name: "Lag mat", icon: "🍲", mins: 50, needs: { hunger: 60, fun: 10 }, skill: "cooking", xp: 14 },
      { id: "snack", name: "Stek noe raskt", icon: "🥞", mins: 25, needs: { hunger: 32, fun: 6 }, skill: "cooking", xp: 6 }
    ],
    coffee: [
      { id: "espresso", name: "Drikk kaffe", icon: "☕", mins: 12, needs: { energy: 18, fun: 6, bladder: -8 } }
    ],
    espresso: [
      { id: "espresso", name: "Drikk espresso", icon: "☕", mins: 10, needs: { energy: 28, fun: 10, bladder: -10 } }
    ],
    bed: [
      { id: "sleep", name: "Sov", icon: "😴", mins: 420, needs: { energy: 90 }, sleep: true },
      { id: "nap", name: "Ta en lur", icon: "💤", mins: 90, needs: { energy: 35 }, sleep: true }
    ],
    betterbed: [
      { id: "sleep", name: "Sov godt", icon: "😴", mins: 390, needs: { energy: 100, fun: 8 }, sleep: true },
      { id: "nap", name: "Ta en lur", icon: "💤", mins: 80, needs: { energy: 42 }, sleep: true }
    ],
    shower: [
      { id: "shower", name: "Dusj", icon: "🚿", mins: 30, needs: { hygiene: 80, fun: 6 } }
    ],
    toilet: [
      { id: "toilet", name: "Gå på do", icon: "🚽", mins: 12, needs: { bladder: 100 } }
    ],
    sink: [
      { id: "wash", name: "Vask hendene", icon: "🧼", mins: 8, needs: { hygiene: 18 } }
    ],
    hottub: [
      { id: "soak", name: "Bad i boblebad", icon: "🛁", mins: 40, needs: { hygiene: 50, fun: 30, energy: 10, social: 4 } }
    ],
    sofa: [
      { id: "relax", name: "Slapp av", icon: "😌", mins: 30, needs: { energy: 16, fun: 12, social: -2 } },
      { id: "tv", name: "Se på TV", icon: "📺", mins: 40, needs: { fun: 28, energy: 6 } }
    ],
    designsofa: [
      { id: "relax", name: "Slapp av", icon: "😌", mins: 30, needs: { energy: 22, fun: 18 } },
      { id: "tv", name: "Se på TV", icon: "📺", mins: 40, needs: { fun: 32, energy: 8 } }
    ],
    tv: [
      { id: "tv", name: "Se på TV", icon: "📺", mins: 45, needs: { fun: 34, energy: 4 } }
    ],
    bigtv: [
      { id: "tv", name: "Se på stor TV", icon: "📺", mins: 45, needs: { fun: 46, energy: 6 } }
    ],
    bookshelf: [
      { id: "read", name: "Les bok", icon: "📖", mins: 40, needs: { fun: 26, energy: 4 }, skill: "charisma", xp: 6 }
    ],
    desk: [
      { id: "work", name: "Jobb hjemmefra", icon: "💼", mins: 70, needs: { energy: -18, fun: -8, hunger: -8 }, pay: true, skill: "tech", xp: 10 },
      { id: "chat", name: "Chat med venner", icon: "💬", mins: 30, needs: { social: 28, fun: 10 }, skill: "charisma", xp: 8 }
    ],
    pc: [
      { id: "work", name: "Jobb hjemmefra", icon: "💼", mins: 70, needs: { energy: -18, fun: -8, hunger: -8 }, pay: true, skill: "tech", xp: 12 },
      { id: "game", name: "Spill spill", icon: "🎮", mins: 40, needs: { fun: 36, energy: -6 }, skill: "tech", xp: 8 },
      { id: "chat", name: "Chat med venner", icon: "💬", mins: 30, needs: { social: 30, fun: 12 }, skill: "charisma", xp: 8 }
    ],
    gamingpc: [
      { id: "work", name: "Jobb hjemmefra", icon: "💼", mins: 65, needs: { energy: -16, fun: -4, hunger: -8 }, pay: true, skill: "tech", xp: 14 },
      { id: "game", name: "Spill spill", icon: "🎮", mins: 40, needs: { fun: 50, energy: -4 }, skill: "tech", xp: 10 },
      { id: "chat", name: "Chat med venner", icon: "💬", mins: 30, needs: { social: 32, fun: 14 }, skill: "charisma", xp: 8 }
    ],
    plant: [
      { id: "garden", name: "Stell hagen", icon: "🌱", mins: 25, needs: { fun: 16, hygiene: -6, energy: -6 } }
    ],
    grill: [
      { id: "grill", name: "Grill middag", icon: "🔥", mins: 40, needs: { hunger: 48, fun: 14 }, skill: "cooking", xp: 10 },
      { id: "invite", name: "Inviter nabo", icon: "👋", mins: 8, invite: true }
    ],
    art: [
      { id: "admire", name: "Beundre kunst", icon: "🖼️", mins: 18, needs: { fun: 22 } }
    ]
  };

  var NPC_DEFS = [
    { id: "liv", name: "Liv", hair: "bob", hairColor: "#6b3a1f", outfit: "#c45c4a", skin: "#f3d2b5" },
    { id: "jonas", name: "Jonas", hair: "short", hairColor: "#2b2118", outfit: "#3a5f9a", skin: "#e0b089" },
    { id: "ingrid", name: "Ingrid", hair: "long", hairColor: "#c9a227", outfit: "#6b4a8b", skin: "#f6e0c8" }
  ];

  var SOCIAL_ACTIONS = [
    { id: "talk", name: "Snakk", icon: "💬", mins: 20, needs: { social: 24, fun: 6 }, rel: 8, skill: "charisma", xp: 8 },
    { id: "joke", name: "Fortell vits", icon: "😄", mins: 16, needs: { social: 16, fun: 18 }, rel: 7, skill: "charisma", xp: 10 },
    { id: "compliment", name: "Gi kompliment", icon: "💐", mins: 12, needs: { social: 14, fun: 8 }, rel: 10, skill: "charisma", xp: 6 },
    { id: "dinner", name: "Lag middag sammen", icon: "🍝", mins: 50, needs: { social: 28, hunger: 40, fun: 16 }, rel: 12, skill: "cooking", xp: 12 },
    { id: "flirt", name: "Flørt", icon: "💕", mins: 18, needs: { social: 18, fun: 20 }, rel: 14, skill: "charisma", xp: 8, minRel: 35 }
  ];

  var CAREERS = [
    { title: "Praktikant", pay: 90, needTech: 1, needChar: 1 },
    { title: "Assistent", pay: 140, needTech: 2, needChar: 2 },
    { title: "Konsulent", pay: 210, needTech: 4, needChar: 3 },
    { title: "Spesialist", pay: 300, needTech: 6, needChar: 4 },
    { title: "Leder", pay: 420, needTech: 8, needChar: 6 }
  ];

  var canvas = document.getElementById("world");
  var ctx = canvas.getContext("2d");
  var portrait = document.getElementById("portrait");
  var pctx = portrait.getContext("2d");
  var preview = document.getElementById("createPreview");
  var pvctx = preview.getContext("2d");

  var state = null;
  var cam = { x: 0, y: 0, zoom: 1, fit: 1 };
  var pointer = { down: false, x: 0, y: 0, lx: 0, ly: 0, moved: false, pinch: 0, pan: false };
  var hoverTile = null;
  var selectedObj = null;
  var placing = null;
  var lastTs = 0;
  var audioCtx = null;
  var toastTimer = 0;
  var uiTick = 0;
  var running = false;

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function key(x, y) { return x + "," + y; }
  function inBounds(x, y) { return x >= 0 && y >= 0 && x < GRID_W && y < GRID_H; }

  function roomAt(x, y) {
    for (var i = 0; i < ROOMS.length; i++) {
      var r = ROOMS[i];
      if (x >= r.x && y >= r.y && x < r.x + r.w && y < r.y + r.h) return r;
    }
    return null;
  }

  function iso(x, y) {
    return { x: (x - y) * (TILE_W / 2), y: (x + y) * (TILE_H / 2) };
  }

  function worldToScreen(wx, wy) {
    var p = iso(wx, wy);
    return {
      x: (p.x + cam.x) * cam.zoom + canvas.clientWidth / 2,
      y: (p.y + cam.y) * cam.zoom + canvas.clientHeight / 2
    };
  }

  function screenToWorld(sx, sy) {
    var x = (sx - canvas.clientWidth / 2) / cam.zoom - cam.x;
    var y = (sy - canvas.clientHeight / 2) / cam.zoom - cam.y;
    var gx = (x / (TILE_W / 2) + y / (TILE_H / 2)) / 2;
    var gy = (y / (TILE_H / 2) - x / (TILE_W / 2)) / 2;
    return { x: gx, y: gy };
  }

  function defaultObjects() {
    return [
      obj("fridge", 0, 1),
      obj("stove", 0, 3),
      obj("coffee", 3, 0),
      obj("sofa", 8, 2),
      obj("tv", 12, 0),
      obj("bookshelf", 13, 3),
      obj("toilet", 0, 7),
      obj("sink", 0, 8),
      obj("shower", 2, 8),
      obj("bed", 5, 7),
      obj("desk", 10, 7),
      obj("pc", 12, 7),
      obj("plant", 1, 12),
      obj("grill", 8, 12),
      obj("plant", 12, 12)
    ];
  }

  var objSeq = 1;
  function obj(type, x, y) {
    return { id: "o" + (objSeq++), type: type, x: x, y: y };
  }

  function newState(sim) {
    objSeq = 1;
    return {
      sim: sim,
      needs: { hunger: 72, energy: 80, social: 64, fun: 68, hygiene: 76, bladder: 82 },
      money: 1800,
      day: 1,
      minutes: 8 * 60,
      speed: 1,
      paused: false,
      mode: "live",
      skills: { cooking: 1, tech: 1, charisma: 1 },
      xp: { cooking: 0, tech: 0, charisma: 0 },
      career: 0,
      rel: { liv: 18, jonas: 12, ingrid: 16 },
      objects: defaultObjects(),
      queue: [],
      npcs: [],
      muted: false,
      thought: null,
      speech: null,
      passedOut: false,
      accident: false,
      lastNpcDay: 0,
      workDoneDay: 0
    };
  }

  function defaultSim() {
    return {
      name: "Nora",
      hair: "bob",
      hairColor: "#6b3a1f",
      outfit: "#3d7a5a",
      skin: "#f3d2b5",
      traits: ["social", "foodie"]
    };
  }

  function hasTrait(id) {
    return state && state.sim.traits.indexOf(id) !== -1;
  }

  function occupyMap() {
    var map = {};
    if (!state) return map;
    state.objects.forEach(function (o) {
      var def = CATALOG[o.type];
      for (var dx = 0; dx < def.w; dx++) {
        for (var dy = 0; dy < def.h; dy++) {
          map[key(o.x + dx, o.y + dy)] = o.id;
        }
      }
    });
    return map;
  }

  function walkable(x, y, occ) {
    if (!inBounds(x, y)) return false;
    occ = occ || occupyMap();
    return !occ[key(x, y)];
  }

  function canStep(x1, y1, x2, y2, occ) {
    if (!walkable(x2, y2, occ)) return false;
    var a = roomAt(x1, y1);
    var b = roomAt(x2, y2);
    if (!a || !b) return false;
    if (a.id === b.id) return true;
    return !!DOORS[x1 + "," + y1 + ">" + x2 + "," + y2];
  }

  function neighbors(x, y, occ) {
    var dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    var out = [];
    for (var i = 0; i < dirs.length; i++) {
      var nx = x + dirs[i][0];
      var ny = y + dirs[i][1];
      if (canStep(x, y, nx, ny, occ)) out.push({ x: nx, y: ny });
    }
    return out;
  }

  function findPath(sx, sy, tx, ty) {
    sx = Math.round(sx); sy = Math.round(sy);
    tx = Math.round(tx); ty = Math.round(ty);
    var occ = occupyMap();
    if (!walkable(tx, ty, occ) && !(sx === tx && sy === ty)) return null;
    var start = key(sx, sy);
    var goal = key(tx, ty);
    var open = [{ x: sx, y: sy, g: 0, f: 0 }];
    var came = {};
    var gScore = {};
    gScore[start] = 0;
    var seen = {};
    while (open.length) {
      open.sort(function (a, b) { return a.f - b.f; });
      var cur = open.shift();
      var ck = key(cur.x, cur.y);
      if (seen[ck]) continue;
      seen[ck] = true;
      if (ck === goal) {
        var path = [{ x: cur.x, y: cur.y }];
        while (came[ck]) {
          ck = came[ck];
          path.push({ x: +ck.split(",")[0], y: +ck.split(",")[1] });
        }
        path.reverse();
        return path;
      }
      neighbors(cur.x, cur.y, occ).forEach(function (n) {
        var nk = key(n.x, n.y);
        var g = cur.g + 1;
        if (gScore[nk] == null || g < gScore[nk]) {
          gScore[nk] = g;
          came[nk] = ck;
          var h = Math.abs(n.x - tx) + Math.abs(n.y - ty);
          open.push({ x: n.x, y: n.y, g: g, f: g + h });
        }
      });
    }
    return null;
  }

  function interactionTiles(o) {
    var def = CATALOG[o.type];
    var occ = occupyMap();
    var tiles = [];
    var seen = {};
    for (var dx = 0; dx < def.w; dx++) {
      for (var dy = 0; dy < def.h; dy++) {
        var dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
        for (var i = 0; i < dirs.length; i++) {
          var nx = o.x + dx + dirs[i][0];
          var ny = o.y + dy + dirs[i][1];
          var k = key(nx, ny);
          if (!seen[k] && walkable(nx, ny, occ) && roomAt(nx, ny)) {
            seen[k] = true;
            tiles.push({ x: nx, y: ny });
          }
        }
      }
    }
    return tiles;
  }

  function nearestInteract(o, fromX, fromY) {
    var tiles = interactionTiles(o);
    var best = null;
    var bestD = 1e9;
    tiles.forEach(function (t) {
      var path = findPath(fromX, fromY, t.x, t.y);
      if (!path) return;
      if (path.length < bestD) {
        bestD = path.length;
        best = { tile: t, path: path };
      }
    });
    return best;
  }

  function moodValue() {
    var s = 0;
    NEED_KEYS.forEach(function (k) { s += state.needs[k]; });
    var m = s / NEED_KEYS.length;
    m += comfortBonus() * 0.4;
    if (hasTrait("tidy")) m += 3;
    return clamp(m, 0, 100);
  }

  function comfortBonus() {
    var c = 0;
    state.objects.forEach(function (o) { c += CATALOG[o.type].comfort || 0; });
    return Math.min(18, c * 0.35);
  }

  function moodName(m) {
    if (m >= 78) return "Strålende";
    if (m >= 60) return "Fornøyd";
    if (m >= 42) return "Helt grei";
    if (m >= 25) return "Gretten";
    return "Elendig";
  }

  function periodName(mins) {
    var h = Math.floor(mins / 60) % 24;
    if (h >= 6 && h < 10) return "Morgen";
    if (h >= 10 && h < 17) return "Dag";
    if (h >= 17 && h < 21) return "Kveld";
    return "Natt";
  }

  function formatTime(mins) {
    var h = Math.floor(mins / 60) % 24;
    var m = Math.floor(mins % 60);
    return (h < 10 ? "0" : "") + h + ":" + (m < 10 ? "0" : "") + m;
  }

  function formatMoney(n) {
    var s = Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ");
    return s + " kr";
  }

  function ensureAudio() {
    if (state && state.muted) return null;
    if (!audioCtx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      audioCtx = new AC();
    }
    if (audioCtx.state === "suspended") audioCtx.resume();
    return audioCtx;
  }

  function sfx(freq, dur, type, gain) {
    var ac = ensureAudio();
    if (!ac) return;
    var o = ac.createOscillator();
    var g = ac.createGain();
    o.type = type || "sine";
    o.frequency.value = freq;
    g.gain.value = gain || 0.04;
    o.connect(g); g.connect(ac.destination);
    o.start();
    g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
    o.stop(ac.currentTime + dur);
  }

  function toast(msg) {
    var el = document.getElementById("toast");
    el.textContent = msg;
    el.hidden = false;
    toastTimer = 2.4;
  }

  function save() {
    if (!state) return;
    try {
      var dump = {
        sim: state.sim,
        needs: state.needs,
        money: state.money,
        day: state.day,
        minutes: state.minutes,
        speed: state.speed,
        skills: state.skills,
        xp: state.xp,
        career: state.career,
        rel: state.rel,
        objects: state.objects,
        muted: state.muted,
        lastNpcDay: state.lastNpcDay,
        workDoneDay: state.workDoneDay,
        objSeq: objSeq
      };
      localStorage.setItem(SAVE_KEY, JSON.stringify(dump));
    } catch (e) {}
  }

  function loadSave() {
    try {
      var raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch (e) { return null; }
  }

  function applySave(dump) {
    objSeq = dump.objSeq || 40;
    state = newState(dump.sim || defaultSim());
    state.needs = dump.needs || state.needs;
    state.money = dump.money;
    state.day = dump.day;
    state.minutes = dump.minutes;
    state.speed = dump.speed || 1;
    state.skills = dump.skills || state.skills;
    state.xp = dump.xp || state.xp;
    state.career = dump.career || 0;
    state.rel = dump.rel || state.rel;
    state.objects = dump.objects || defaultObjects();
    state.muted = !!dump.muted;
    state.lastNpcDay = dump.lastNpcDay || 0;
    state.workDoneDay = dump.workDoneDay || 0;
    state.queue = [];
    state.npcs = [];
    state.simActor = makeActor(state.sim, 7, 3, false);
  }

  function makeActor(look, x, y, npc) {
    return {
      look: look,
      x: x, y: y,
      px: x, py: y,
      path: [],
      facing: 1,
      bob: 0,
      npc: !!npc,
      action: null,
      thought: null,
      speech: null
    };
  }

  function addXp(skill, amount) {
    if (!skill) return;
    state.xp[skill] += amount;
    var need = state.skills[skill] * 28;
    while (state.xp[skill] >= need && state.skills[skill] < 10) {
      state.xp[skill] -= need;
      state.skills[skill] += 1;
      need = state.skills[skill] * 28;
      toast(skillName(skill) + " er nå nivå " + state.skills[skill] + "!");
      sfx(660, 0.18, "triangle", 0.05);
      maybePromote();
    }
  }

  function skillName(s) {
    return s === "cooking" ? "Matlaging" : s === "tech" ? "Teknologi" : "Karisma";
  }

  function maybePromote() {
    var next = CAREERS[state.career + 1];
    if (!next) return;
    if (state.skills.tech >= next.needTech && state.skills.charisma >= next.needChar) {
      state.career += 1;
      toast("Forfremmelse! Du er nå " + CAREERS[state.career].title + ".");
      sfx(520, 0.25, "square", 0.04);
    }
  }

  function applyNeeds(delta, scale) {
    scale = scale || 1;
    Object.keys(delta || {}).forEach(function (k) {
      var v = delta[k] * scale;
      if (k === "hunger" && hasTrait("foodie") && v > 0) v *= 1.2;
      if (k === "social" && hasTrait("social") && v > 0) v *= 1.2;
      if (k === "fun" && hasTrait("creative") && v > 0) v *= 1.15;
      state.needs[k] = clamp(state.needs[k] + v, 0, 100);
    });
  }

  function decayNeeds(gameMins) {
    var h = gameMins / 60;
    var sleeping = state.simActor && state.simActor.action && state.simActor.action.sleep;
    state.needs.hunger = clamp(state.needs.hunger - 5.2 * h, 0, 100);
    state.needs.energy = clamp(state.needs.energy - (sleeping ? 0 : (hasTrait("ambitious") ? 4.6 : 3.8) * h), 0, 100);
    state.needs.social = clamp(state.needs.social - (hasTrait("social") ? 5.4 : 4.2) * h, 0, 100);
    state.needs.fun = clamp(state.needs.fun - 4.4 * h, 0, 100);
    state.needs.hygiene = clamp(state.needs.hygiene - (hasTrait("tidy") ? 2.2 : 3.2) * h, 0, 100);
    state.needs.bladder = clamp(state.needs.bladder - 6.0 * h, 0, 100);
  }

  function lowestNeed() {
    var low = NEED_KEYS[0];
    NEED_KEYS.forEach(function (k) {
      if (state.needs[k] < state.needs[low]) low = k;
    });
    return low;
  }

  function enqueueObjectAction(objId, actionId) {
    var o = state.objects.filter(function (x) { return x.id === objId; })[0];
    if (!o) return;
    var list = ACTIONS[o.type] || [];
    var act = list.filter(function (a) { return a.id === actionId; })[0];
    if (!act) return;
    if (state.queue.length >= 6) {
      toast("Køen er full.");
      return;
    }
    state.queue.push({ kind: "object", objId: objId, actionId: actionId, icon: act.icon, name: act.name });
    sfx(420, 0.08, "sine", 0.03);
    renderQueue();
    hideMenu();
  }

  function enqueueSocial(npcId, actionId) {
    var npc = state.npcs.filter(function (n) { return n.id === npcId; })[0];
    if (!npc) return;
    var act = SOCIAL_ACTIONS.filter(function (a) { return a.id === actionId; })[0];
    if (!act) return;
    if (act.minRel && state.rel[npcId] < act.minRel) {
      toast("Bli bedre kjent først.");
      return;
    }
    if (state.queue.length >= 6) {
      toast("Køen er full.");
      return;
    }
    state.queue.push({ kind: "social", npcId: npcId, actionId: actionId, icon: act.icon, name: act.name });
    sfx(480, 0.08, "sine", 0.03);
    renderQueue();
    hideMenu();
  }

  function cancelQueue(i) {
    if (i === 0 && state.simActor.action) {
      state.simActor.action = null;
      state.simActor.path = [];
    }
    state.queue.splice(i, 1);
    renderQueue();
  }

  function startNextAction() {
    var actor = state.simActor;
    if (!state.queue.length || actor.action || actor.path.length || actor.pending) return;
    var item = state.queue[0];
    if (item.kind === "object") {
      var o = state.objects.filter(function (x) { return x.id === item.objId; })[0];
      if (!o) { state.queue.shift(); renderQueue(); return; }
      var found = nearestInteract(o, actor.x, actor.y);
      if (!found) {
        toast("Kommer ikke fram til " + CATALOG[o.type].name.toLowerCase() + ".");
        state.queue.shift();
        renderQueue();
        return;
      }
      actor.path = found.path.slice(1);
      actor.pending = { item: item, target: found.tile };
    } else {
      var npc = state.npcs.filter(function (n) { return n.id === item.npcId; })[0];
      if (!npc) { state.queue.shift(); renderQueue(); return; }
      var tx = Math.round(npc.x);
      var ty = Math.round(npc.y);
      var path = findPath(actor.x, actor.y, tx, ty);
      if (!path) {
        var adj = [[1, 0], [-1, 0], [0, 1], [0, -1]];
        for (var i = 0; i < adj.length && !path; i++) {
          path = findPath(actor.x, actor.y, tx + adj[i][0], ty + adj[i][1]);
        }
      }
      if (!path) {
        toast("Finner ikke naboen.");
        state.queue.shift();
        renderQueue();
        return;
      }
      actor.path = path.slice(1);
      actor.pending = { item: item, target: { x: tx, y: ty } };
    }
  }

  function beginPerform(actor) {
    var pending = actor.pending;
    actor.pending = null;
    if (!pending) return;
    var item = pending.item;
    if (item.kind === "object") {
      var o = state.objects.filter(function (x) { return x.id === item.objId; })[0];
      var act = (ACTIONS[o.type] || []).filter(function (a) { return a.id === item.actionId; })[0];
      if (!o || !act) { state.queue.shift(); renderQueue(); return; }
      if (act.invite) {
        inviteNeighbor();
        state.queue.shift();
        renderQueue();
        return;
      }
      actor.action = {
        name: act.name,
        mins: act.mins,
        left: act.mins,
        needs: act.needs,
        skill: act.skill,
        xp: act.xp,
        pay: act.pay,
        sleep: act.sleep,
        objType: o.type
      };
      if (act.sleep) actor.speech = { text: "Zzz", t: 2 };
      sfx(300, 0.1, "triangle", 0.03);
    } else {
      var npc = state.npcs.filter(function (n) { return n.id === item.npcId; })[0];
      var sact = SOCIAL_ACTIONS.filter(function (a) { return a.id === item.actionId; })[0];
      if (!npc || !sact) { state.queue.shift(); renderQueue(); return; }
      actor.action = {
        name: sact.name,
        mins: sact.mins,
        left: sact.mins,
        needs: sact.needs,
        skill: sact.skill,
        xp: sact.xp,
        rel: sact.rel,
        npcId: npc.id,
        social: true
      };
      actor.speech = { text: socialLine(sact.id, npc.look.name), t: 2.4 };
      npc.speech = { text: replyLine(sact.id), t: 2.4 };
      sfx(540, 0.12, "sine", 0.035);
    }
  }

  function socialLine(id, name) {
    if (id === "joke") return "Har du hørt den om…";
    if (id === "compliment") return "Så fin du er i dag, " + name + "!";
    if (id === "dinner") return "Skal vi lage middag?";
    if (id === "flirt") return "Du gjør dagen lysere.";
    return "Hei, " + name + "!";
  }

  function replyLine(id) {
    if (id === "joke") return "Haha!";
    if (id === "compliment") return "Takk!";
    if (id === "dinner") return "Gjerne!";
    if (id === "flirt") return "Å, så søtt.";
    return "Hyggelig!";
  }

  function finishAction(actor) {
    var act = actor.action;
    actor.action = null;
    if (!act) return;
    var scale = 1;
    if (act.objType === "betterbed" || act.objType === "designsofa" || act.objType === "bigtv" || act.objType === "gamingpc" || act.objType === "espresso" || act.objType === "hottub") scale = 1.15;
    applyNeeds(act.needs, scale);
    if (act.skill) addXp(act.skill, act.xp || 6);
    if (act.pay) {
      var pay = CAREERS[state.career].pay;
      if (hasTrait("ambitious")) pay = Math.round(pay * 1.2);
      pay = Math.round(pay * (0.7 + state.skills.tech * 0.06));
      state.money += pay;
      toast("Du tjente " + formatMoney(pay) + " på hjemmekontoret.");
    }
    if (act.social && act.npcId) {
      state.rel[act.npcId] = clamp(state.rel[act.npcId] + (act.rel || 6), 0, 100);
    }
    state.queue.shift();
    renderQueue();
    sfx(620, 0.1, "sine", 0.03);
    save();
  }

  function inviteNeighbor() {
    if (state.npcs.length >= 2) {
      toast("Det er allerede gjester her.");
      return;
    }
    var present = {};
    state.npcs.forEach(function (n) { present[n.id] = true; });
    var pick = NPC_DEFS.filter(function (d) { return !present[d.id]; })[0];
    if (!pick) return;
    spawnNpc(pick);
    toast(pick.name + " kommer på besøk!");
    sfx(500, 0.15, "triangle", 0.04);
  }

  function spawnNpc(def) {
    var actor = makeActor(def, 7, 13, true);
    actor.id = def.id;
    actor.leaveAt = state.minutes + 180 + Math.random() * 80;
    actor.wander = 0;
    state.npcs.push(actor);
    applyNeeds({ social: 6 });
  }

  function maybeVisit() {
    if (state.npcs.length) return;
    if (state.lastNpcDay === state.day) return;
    var h = Math.floor(state.minutes / 60) % 24;
    if (h >= 16 && h <= 19 && Math.random() < 0.002) {
      state.lastNpcDay = state.day;
      inviteNeighbor();
    }
  }

  function updateActor(actor, dt, gameMins) {
    actor.bob += dt * 6;
    if (actor.speech) {
      actor.speech.t -= dt;
      if (actor.speech.t <= 0) actor.speech = null;
    }
    if (actor.thought) {
      actor.thought.t -= dt;
      if (actor.thought.t <= 0) actor.thought = null;
    }
    if (actor.path.length) {
      var next = actor.path[0];
      var spd = (moodValue() < 30 ? 1.5 : 2.4) * (state.speed || 1);
      if (state.paused) spd = 0;
      var dx = next.x - actor.px;
      var dy = next.y - actor.py;
      var dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < 0.04 || spd === 0 && dist < 0.04) {
        actor.px = next.x; actor.py = next.y;
        actor.x = next.x; actor.y = next.y;
        actor.path.shift();
      } else if (spd > 0) {
        var step = Math.min(dist, spd * dt);
        actor.px += dx / dist * step;
        actor.py += dy / dist * step;
        actor.facing = dx - dy >= 0 ? 1 : -1;
      }
      return;
    }
    if (actor.pending) beginPerform(actor);
    if (actor.action) {
      if (!state.paused) {
        actor.action.left -= gameMins;
        if (actor.action.sleep) {
          state.needs.energy = clamp(state.needs.energy + gameMins * 0.22, 0, 100);
        }
        if (actor.action.left <= 0) finishAction(actor);
      }
    }
  }

  function updateNpcs(dt, gameMins) {
    state.npcs.forEach(function (n) {
      updateActor(n, dt, gameMins);
      if (state.paused) return;
      n.wander -= gameMins;
      if (!n.path.length && !n.action && n.wander <= 0) {
        n.wander = 25 + Math.random() * 40;
        var tx = 2 + Math.floor(Math.random() * 10);
        var ty = 2 + Math.floor(Math.random() * 10);
        var path = findPath(Math.round(n.x), Math.round(n.y), tx, ty);
        if (path) n.path = path.slice(1);
      }
      if (state.minutes > n.leaveAt && !n.path.length) {
        var home = findPath(Math.round(n.x), Math.round(n.y), 7, 13);
        if (home && home.length > 1) n.path = home.slice(1);
        else {
          n.gone = true;
          toast(n.look.name + " gikk hjem.");
        }
      }
    });
    state.npcs = state.npcs.filter(function (n) { return !n.gone; });
  }

  function checkConsequences() {
    var actor = state.simActor;
    if (state.needs.energy <= 0 && !state.passedOut) {
      state.passedOut = true;
      actor.path = [];
      actor.action = { name: "Besvimt", mins: 180, left: 180, needs: { energy: 50 }, sleep: true };
      actor.thought = { text: "Jeg… må… sove…", t: 3 };
      toast(state.sim.name + " besvimte av utmattelse.");
      sfx(180, 0.3, "sawtooth", 0.03);
    }
    if (state.needs.energy > 20) state.passedOut = false;
    if (state.needs.bladder <= 0 && !state.accident) {
      state.accident = true;
      state.needs.hygiene = clamp(state.needs.hygiene - 40, 0, 100);
      state.needs.fun = clamp(state.needs.fun - 15, 0, 100);
      actor.thought = { text: "Å nei…", t: 3 };
      toast("Uhell! Hygiene stupte.");
    }
    if (state.needs.bladder > 25) state.accident = false;
    var low = lowestNeed();
    if (state.needs[low] < 28 && !actor.thought && Math.random() < 0.01) {
      actor.thought = { text: NEED_THOUGHTS[low], t: 3.2 };
    }
  }

  function advanceTime(gameMins) {
    state.minutes += gameMins;
    while (state.minutes >= 24 * 60) {
      state.minutes -= 24 * 60;
      state.day += 1;
      toast("Dag " + state.day + " begynner.");
    }
  }

  function doWorkShift() {
    if (state.workDoneDay === state.day) {
      toast("Du har allerede jobbet skiftet i dag.");
      return;
    }
    if (state.needs.energy < 18) {
      toast("Du er for sliten til å dra på jobb.");
      return;
    }
    var pay = CAREERS[state.career].pay * 6;
    if (hasTrait("ambitious")) pay = Math.round(pay * 1.15);
    state.money += pay;
    state.workDoneDay = state.day;
    applyNeeds({ energy: -28, fun: -12, hunger: -18, social: -8, bladder: -20, hygiene: -10 });
    addXp("tech", 16);
    addXp("charisma", 8);
    advanceTime(8 * 60);
    toast("Skiftet er ferdig. Lønn: " + formatMoney(pay));
    sfx(400, 0.2, "square", 0.035);
    save();
    refreshHud();
  }

  function resize() {
    var wrap = document.getElementById("stageWrap");
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = wrap.clientWidth;
    var h = wrap.clientHeight;
    canvas.width = Math.max(1, Math.floor(w * dpr));
    canvas.height = Math.max(1, Math.floor(h * dpr));
    canvas.style.width = w + "px";
    canvas.style.height = h + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    portrait.width = 72; portrait.height = 72;
    preview.width = 96; preview.height = 112;
  }

  function fitCamera() {
    var minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
    [[0, 0], [GRID_W, 0], [0, GRID_H], [GRID_W, GRID_H]].forEach(function (c) {
      var p = iso(c[0], c[1]);
      minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
      minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
    });
    var bw = maxX - minX + 48;
    var bh = maxY - minY + 70;
    var zx = canvas.clientWidth / bw;
    var zy = canvas.clientHeight / bh;
    cam.fit = Math.min(zx, zy) * 1.02;
    cam.zoom = canvas.clientWidth < 700 ? cam.fit * 1.38 : cam.fit;
    cam.x = -((minX + maxX) / 2);
    cam.y = -((minY + maxY) / 2) - 10;
  }

  function shade(hex, amt) {
    var n = parseInt(hex.slice(1), 16);
    var r = clamp((n >> 16) + amt, 0, 255);
    var g = clamp(((n >> 8) & 255) + amt, 0, 255);
    var b = clamp((n & 255) + amt, 0, 255);
    return "rgb(" + r + "," + g + "," + b + ")";
  }

  function drawDiamond(x, y, fill, stroke) {
    var p = iso(x, y);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x + TILE_W / 2, p.y + TILE_H / 2);
    ctx.lineTo(p.x, p.y + TILE_H);
    ctx.lineTo(p.x - TILE_W / 2, p.y + TILE_H / 2);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }

  function drawBox(x, y, w, d, h, color) {
    var p = iso(x, y);
    var p2 = iso(x + w, y);
    var p3 = iso(x + w, y + d);
    var p4 = iso(x, y + d);
    ctx.beginPath();
    ctx.moveTo(p4.x, p4.y - h);
    ctx.lineTo(p3.x, p3.y - h);
    ctx.lineTo(p3.x, p3.y);
    ctx.lineTo(p4.x, p4.y);
    ctx.closePath();
    ctx.fillStyle = shade(color, -28);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(p2.x, p2.y - h);
    ctx.lineTo(p3.x, p3.y - h);
    ctx.lineTo(p3.x, p3.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.closePath();
    ctx.fillStyle = shade(color, -12);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - h);
    ctx.lineTo(p2.x, p2.y - h);
    ctx.lineTo(p3.x, p3.y - h);
    ctx.lineTo(p4.x, p4.y - h);
    ctx.closePath();
    ctx.fillStyle = shade(color, 18);
    ctx.fill();
  }

  function lighting() {
    var h = (state.minutes / 60) % 24;
    if (h >= 10 && h < 17) return { overlay: "rgba(255, 236, 190, 0.03)", sky: "#1d3d4a" };
    if (h >= 6 && h < 10) return { overlay: "rgba(255, 186, 110, 0.10)", sky: "#3a4a38" };
    if (h >= 17 && h < 21) return { overlay: "rgba(255, 120, 70, 0.14)", sky: "#3a2a28" };
    return { overlay: "rgba(12, 22, 48, 0.38)", sky: "#10182a" };
  }

  function drawWalls() {
    function wallSeg(x1, y1, x2, y2) {
      var a = iso(x1, y1);
      var b = iso(x2, y2);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.lineTo(b.x, b.y - 36);
      ctx.lineTo(a.x, a.y - 36);
      ctx.closePath();
      ctx.fillStyle = "rgba(92, 68, 48, 0.92)";
      ctx.fill();
      ctx.strokeStyle = "rgba(60, 42, 28, 0.5)";
      ctx.stroke();
    }
    wallSeg(0, 0, 14, 0);
    wallSeg(0, 0, 0, 10);
    wallSeg(6, 0, 6, 2);
    wallSeg(6, 4, 6, 5);
    wallSeg(0, 6, 1, 6);
    wallSeg(3, 6, 6, 6);
    wallSeg(8, 6, 10, 6);
    wallSeg(12, 6, 14, 6);
    wallSeg(4, 6, 4, 7);
    wallSeg(4, 9, 4, 10);
    wallSeg(9, 6, 9, 7);
    wallSeg(9, 9, 9, 10);
    wallSeg(0, 10, 1, 10);
    wallSeg(3, 10, 6, 10);
    wallSeg(7, 10, 11, 10);
    wallSeg(12, 10, 14, 10);
  }

  function drawObject(o, ghost) {
    var def = CATALOG[o.type];
    var h = def.height;
    ctx.save();
    if (ghost) ctx.globalAlpha = 0.55;
    drawBox(o.x, o.y, def.w, def.h, h, def.color);
    var top = iso(o.x + def.w * 0.5, o.y + def.h * 0.5);
    ctx.fillStyle = def.accent;
    if (o.type === "tv" || o.type === "bigtv") {
      ctx.fillStyle = "#0d1218";
      ctx.fillRect(top.x - (o.type === "bigtv" ? 18 : 12), top.y - h - 10, o.type === "bigtv" ? 36 : 24, 14);
      ctx.fillStyle = def.accent;
      ctx.fillRect(top.x - (o.type === "bigtv" ? 16 : 10), top.y - h - 8, o.type === "bigtv" ? 32 : 20, 10);
    } else if (o.type === "pc" || o.type === "gamingpc") {
      ctx.fillStyle = "#0d1218";
      ctx.fillRect(top.x - 10, top.y - h - 8, 20, 12);
      ctx.fillStyle = def.accent;
      ctx.fillRect(top.x - 8, top.y - h - 6, 16, 8);
    } else if (o.type === "plant") {
      ctx.fillStyle = "#8b5a32";
      ctx.fillRect(top.x - 6, top.y - 8, 12, 8);
      ctx.fillStyle = "#3dcc6e";
      ctx.beginPath();
      ctx.arc(top.x, top.y - h + 2, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#2a9a4a";
      ctx.beginPath();
      ctx.arc(top.x - 6, top.y - h + 6, 7, 0, Math.PI * 2);
      ctx.arc(top.x + 6, top.y - h + 5, 7, 0, Math.PI * 2);
      ctx.fill();
    } else if (o.type === "bed" || o.type === "betterbed") {
      ctx.fillStyle = "#f4efe4";
      ctx.fillRect(top.x - 18, top.y - h + 1, 14, 8);
      ctx.fillStyle = def.accent;
      ctx.fillRect(top.x - 2, top.y - h + 3, 20, 10);
    } else if (o.type === "fridge") {
      ctx.fillStyle = "#9ab0c0";
      ctx.fillRect(top.x - 8, top.y - h + 4, 16, 2);
      ctx.fillStyle = "#dfe8ee";
      ctx.fillRect(top.x + 5, top.y - h + 10, 2, 8);
    } else if (o.type === "stove") {
      ctx.fillStyle = "#222";
      ctx.beginPath();
      ctx.arc(top.x - 5, top.y - h + 4, 3, 0, Math.PI * 2);
      ctx.arc(top.x + 5, top.y - h + 4, 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (o.type === "sofa" || o.type === "designsofa") {
      ctx.fillStyle = shade(def.color, 20);
      ctx.fillRect(top.x - 16, top.y - h + 2, 32, 6);
    } else if (o.type === "toilet") {
      ctx.fillStyle = "#f4f7f8";
      ctx.beginPath();
      ctx.ellipse(top.x, top.y - h + 4, 7, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (o.type === "shower") {
      ctx.strokeStyle = "rgba(180, 220, 235, 0.8)";
      ctx.strokeRect(top.x - 10, top.y - h - 2, 20, 18);
    } else if (o.type === "grill") {
      ctx.fillStyle = "#e07040";
      ctx.beginPath();
      ctx.arc(top.x, top.y - h + 2, 5, 0, Math.PI * 2);
      ctx.fill();
    } else if (o.type === "bookshelf") {
      ctx.fillStyle = "#c45c4a";
      ctx.fillRect(top.x - 8, top.y - h + 4, 4, 10);
      ctx.fillStyle = "#3a5f9a";
      ctx.fillRect(top.x - 3, top.y - h + 4, 4, 10);
      ctx.fillStyle = "#c9a227";
      ctx.fillRect(top.x + 2, top.y - h + 4, 4, 10);
    } else if (o.type === "coffee" || o.type === "espresso") {
      ctx.fillStyle = "#e8c36a";
      ctx.fillRect(top.x - 4, top.y - h + 2, 8, 6);
    }
    if (selectedObj && selectedObj.id === o.id) {
      var p = iso(o.x, o.y);
      ctx.strokeStyle = "#7dff9a";
      ctx.lineWidth = 2;
      ctx.strokeRect(p.x - 18, p.y - h - 8, 36 + def.w * 10, 28 + def.h * 8);
    }
    ctx.restore();
  }

  function drawPerson(actor, isPlayer) {
    var look = actor.look;
    var p = iso(actor.px + 0.5, actor.py + 0.5);
    var bob = Math.sin(actor.bob) * (actor.path.length ? 2.6 : 0.8);
    var sleeping = actor.action && actor.action.sleep;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(1.55, 1.55);
    ctx.fillStyle = "rgba(0,0,0,0.22)";
    ctx.beginPath();
    ctx.ellipse(0, 6, 12, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    if (sleeping) {
      ctx.fillStyle = look.outfit;
      ctx.fillRect(-14, -8, 28, 10);
      ctx.fillStyle = look.skin;
      ctx.beginPath();
      ctx.arc(-12, -10, 6, 0, Math.PI * 2);
      ctx.fill();
    } else {
      var y = -8 + bob;
      ctx.fillStyle = shade(look.outfit, -20);
      ctx.fillRect(-5, y + 10, 4, 10);
      ctx.fillRect(1, y + 10, 4, 10);
      ctx.fillStyle = look.outfit;
      roundRect(ctx, -8, y - 2, 16, 16, 4);
      ctx.fill();
      ctx.fillStyle = look.skin;
      ctx.beginPath();
      ctx.arc(0, y - 10, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = look.hairColor;
      drawHair(ctx, 0, y - 10, look.hair, 8);
      ctx.fillStyle = "#2b2118";
      ctx.fillRect(-3, y - 11, 2, 2);
      ctx.fillRect(2, y - 11, 2, 2);
    }
    if (isPlayer) {
      var m = moodValue();
      ctx.fillStyle = m >= 60 ? "#3dcc6e" : m >= 35 ? "#e6c84a" : "#e25b4c";
      ctx.beginPath();
      ctx.moveTo(0, -46 + bob);
      ctx.lineTo(8, -36 + bob);
      ctx.lineTo(0, -24 + bob);
      ctx.lineTo(-8, -36 + bob);
      ctx.closePath();
      ctx.fill();
    }
    if (actor.action && actor.action.left != null && actor.action.mins) {
      var prog = 1 - actor.action.left / actor.action.mins;
      ctx.strokeStyle = "rgba(255,255,255,0.25)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, -18, 18, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = "#7dff9a";
      ctx.beginPath();
      ctx.arc(0, -18, 18, -Math.PI / 2, -Math.PI / 2 + prog * Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
    if (actor.thought) drawBubble(p.x, p.y - 78, actor.thought.text, true);
    if (actor.speech) drawBubble(p.x, p.y - 78, actor.speech.text, false);
  }

  function drawHair(c, x, y, style, r) {
    c.beginPath();
    if (style === "short") {
      c.arc(x, y - 2, r + 1, Math.PI, 0);
      c.fill();
    } else if (style === "bob") {
      c.arc(x, y - 1, r + 2, Math.PI * 0.95, Math.PI * 0.05);
      c.fill();
      c.fillRect(x - r - 1, y - 2, 3, 8);
      c.fillRect(x + r - 2, y - 2, 3, 8);
    } else if (style === "long") {
      c.arc(x, y - 2, r + 1, Math.PI, 0);
      c.fill();
      c.fillRect(x - r - 1, y - 2, 4, 14);
      c.fillRect(x + r - 3, y - 2, 4, 14);
    } else {
      c.arc(x, y - 2, r + 1, Math.PI, 0);
      c.fill();
      c.beginPath();
      c.arc(x, y - r - 3, 4, 0, Math.PI * 2);
      c.fill();
    }
  }

  function drawBubble(x, y, text, thought) {
    ctx.font = "11px sans-serif";
    var w = Math.min(150, ctx.measureText(text).width + 14);
    ctx.fillStyle = thought ? "rgba(255,255,255,0.92)" : "rgba(255,248,230,0.95)";
    ctx.strokeStyle = "rgba(40,40,40,0.2)";
    roundRect(ctx, x - w / 2, y - 16, w, 20, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#243028";
    ctx.textAlign = "center";
    ctx.fillText(text, x, y - 2, 140);
  }

  function roundRect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }

  function drawWorld() {
    var w = canvas.clientWidth;
    var h = canvas.clientHeight;
    var light = lighting();
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = light.sky;
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.scale(cam.zoom, cam.zoom);
    ctx.translate(cam.x, cam.y);

    for (var y = 0; y < GRID_H; y++) {
      for (var x = 0; x < GRID_W; x++) {
        var room = roomAt(x, y);
        var fill = room ? ((x + y) % 2 ? room.floor : room.floor2) : "#3a5a40";
        drawDiamond(x, y, fill, "rgba(0,0,0,0.06)");
      }
    }

    if (state.mode === "buy") {
      ctx.globalAlpha = 0.25;
      for (var gy = 0; gy < GRID_H; gy++) {
        for (var gx = 0; gx < GRID_W; gx++) {
          drawDiamond(gx, gy, "rgba(255,255,255,0.08)", "rgba(255,255,255,0.2)");
        }
      }
      ctx.globalAlpha = 1;
    }

    drawWalls();

    var drawList = [];
    state.objects.forEach(function (o) {
      drawList.push({ z: o.x + o.y + CATALOG[o.type].w + CATALOG[o.type].h, kind: "obj", o: o });
    });
    drawList.push({ z: state.simActor.px + state.simActor.py + 0.6, kind: "sim" });
    state.npcs.forEach(function (n) {
      drawList.push({ z: n.px + n.py + 0.6, kind: "npc", n: n });
    });
    drawList.sort(function (a, b) { return a.z - b.z; });
    drawList.forEach(function (d) {
      if (d.kind === "obj") drawObject(d.o);
      else if (d.kind === "sim") drawPerson(state.simActor, true);
      else drawPerson(d.n, false);
    });

    if (placing && hoverTile) {
      drawObject({ type: placing, x: hoverTile.x, y: hoverTile.y, id: "ghost" }, true);
    }

    ROOMS.forEach(function (r) {
      var c = iso(r.x + r.w / 2, r.y + 0.3);
      ctx.fillStyle = "rgba(40, 28, 18, 0.45)";
      ctx.font = "11px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(r.name, c.x, c.y - 8);
    });

    ctx.restore();

    ctx.fillStyle = light.overlay;
    ctx.fillRect(0, 0, w, h);

    if (state.minutes / 60 % 24 >= 21 || state.minutes / 60 % 24 < 6) {
      state.objects.forEach(function (o) {
        if (o.type === "tv" || o.type === "bigtv" || o.type === "pc" || o.type === "gamingpc" || o.type === "grill") {
          var s = worldToScreen(o.x + 0.5, o.y + 0.5);
          var g = ctx.createRadialGradient(s.x, s.y, 4, s.x, s.y, 50 * cam.zoom);
          g.addColorStop(0, "rgba(255, 210, 120, 0.18)");
          g.addColorStop(1, "rgba(255, 210, 120, 0)");
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(s.x, s.y, 50 * cam.zoom, 0, Math.PI * 2);
          ctx.fill();
        }
      });
    }
  }

  function drawPortrait() {
    if (!state) return;
    pctx.clearRect(0, 0, 72, 72);
    pctx.fillStyle = "#1e3a2c";
    pctx.fillRect(0, 0, 72, 72);
    drawMiniSim(pctx, 36, 50, state.sim, 1.15);
  }

  function drawMiniSim(c, x, y, look, s) {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    c.fillStyle = look.outfit;
    c.fillRect(-8, -16, 16, 16);
    c.fillStyle = look.skin;
    c.beginPath();
    c.arc(0, -24, 9, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = look.hairColor;
    drawHair(c, 0, -24, look.hair, 9);
    c.restore();
  }

  function refreshHud() {
    if (!state) return;
    document.getElementById("dayLabel").textContent = "Dag " + state.day;
    document.getElementById("timeLabel").textContent = formatTime(state.minutes);
    document.getElementById("periodLabel").textContent = periodName(state.minutes);
    document.getElementById("moneyLabel").textContent = formatMoney(state.money);
    document.getElementById("simNameHud").textContent = state.sim.name;
    var m = moodValue();
    document.getElementById("moodLabel").textContent = moodName(m);
    document.getElementById("careerLabel").textContent = CAREERS[state.career].title;
    document.getElementById("skCook").textContent = state.skills.cooking;
    document.getElementById("skTech").textContent = state.skills.tech;
    document.getElementById("skChar").textContent = state.skills.charisma;
    NEED_KEYS.forEach(function (k) {
      var row = document.querySelector('.need[data-need="' + k + '"]');
      var v = state.needs[k];
      row.querySelector("b").style.width = v + "%";
      row.classList.toggle("mid", v < 55 && v >= 28);
      row.classList.toggle("low", v < 28);
    });
    var pb = document.getElementById("plumbob");
    var mini = document.getElementById("brandPlumbob");
    pb.classList.toggle("mid", m < 60 && m >= 35);
    pb.classList.toggle("low", m < 35);
    mini.classList.toggle("mid", m < 60 && m >= 35);
    mini.classList.toggle("low", m < 35);
    document.getElementById("btnMute").textContent = state.muted ? "Stille" : "Lyd";
    document.getElementById("btnMute").setAttribute("aria-pressed", state.muted ? "true" : "false");
    document.getElementById("btnPause").setAttribute("aria-pressed", state.paused ? "true" : "false");
    document.querySelectorAll(".spd[data-speed]").forEach(function (b) {
      b.classList.toggle("is-on", !state.paused && +b.getAttribute("data-speed") === state.speed);
    });
    document.getElementById("btnLive").classList.toggle("is-on", state.mode === "live");
    document.getElementById("btnBuy").classList.toggle("is-on", state.mode === "buy");
    document.getElementById("catalog").hidden = state.mode !== "buy";
    document.getElementById("hint").textContent = state.mode === "buy"
      ? "Kjøp-modus: velg gjenstand og trykk i huset"
      : "Trykk på et møbel for å velge handling";
    drawPortrait();
  }

  function renderQueue() {
    var el = document.getElementById("queue");
    el.innerHTML = "";
    state.queue.forEach(function (q, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.title = "Avbryt: " + q.name;
      b.innerHTML = q.icon + '<span class="q-label">' + q.name + "</span>";
      if (i === 0) b.classList.add("is-now");
      b.addEventListener("click", function (ev) {
        ev.stopPropagation();
        cancelQueue(i);
      });
      el.appendChild(b);
    });
  }

  function hideMenu() {
    document.getElementById("actionMenu").hidden = true;
  }

  function showMenu(sx, sy, title, items) {
    var menu = document.getElementById("actionMenu");
    menu.innerHTML = "<h3>" + title + "</h3>";
    items.forEach(function (it) {
      var b = document.createElement("button");
      b.type = "button";
      b.textContent = it.icon + "  " + it.name;
      b.addEventListener("click", function (ev) {
        ev.stopPropagation();
        it.fn();
      });
      menu.appendChild(b);
    });
    menu.hidden = false;
    var wrap = document.getElementById("stageWrap");
    var left = clamp(sx, 8, wrap.clientWidth - 190);
    var top = clamp(sy, 8, wrap.clientHeight - 40 - items.length * 44);
    menu.style.left = left + "px";
    menu.style.top = top + "px";
  }

  function objectAtTile(tx, ty) {
    var occ = occupyMap();
    var id = occ[key(tx, ty)];
    if (!id) return null;
    return state.objects.filter(function (o) { return o.id === id; })[0] || null;
  }

  function npcAtScreen(sx, sy) {
    var hit = null;
    state.npcs.forEach(function (n) {
      var p = worldToScreen(n.px + 0.5, n.py + 0.5);
      var dx = sx - p.x;
      var dy = sy - (p.y - 16);
      if (dx * dx + dy * dy < 42 * 42) hit = n;
    });
    return hit;
  }

  function handleTap(sx, sy) {
    hideMenu();
    if (!state) return;
    if (state.mode === "buy") {
      handleBuyTap(sx, sy);
      return;
    }
    var npc = npcAtScreen(sx, sy);
    if (npc) {
      var items = SOCIAL_ACTIONS.map(function (a) {
        return {
          icon: a.icon,
          name: a.name,
          fn: function () { enqueueSocial(npc.id, a.id); }
        };
      });
      showMenu(sx, sy, npc.look.name + " · " + Math.round(state.rel[npc.id]) + "%", items);
      return;
    }
    var w = screenToWorld(sx, sy);
    var tx = Math.floor(w.x);
    var ty = Math.floor(w.y);
    var o = objectAtTile(tx, ty);
    if (!o) {
      if (walkable(tx, ty)) {
        var path = findPath(state.simActor.x, state.simActor.y, tx, ty);
        if (path) {
          state.simActor.path = path.slice(1);
          state.simActor.pending = null;
        }
      }
      return;
    }
    var acts = ACTIONS[o.type] || [];
    showMenu(sx, sy, CATALOG[o.type].name, acts.map(function (a) {
      return {
        icon: a.icon,
        name: a.name,
        fn: function () { enqueueObjectAction(o.id, a.id); }
      };
    }));
  }

  function canPlace(type, x, y, ignoreId) {
    var def = CATALOG[type];
    if (!def) return false;
    var occ = occupyMap();
    for (var dx = 0; dx < def.w; dx++) {
      for (var dy = 0; dy < def.h; dy++) {
        var tx = x + dx;
        var ty = y + dy;
        if (!inBounds(tx, ty) || !roomAt(tx, ty)) return false;
        var id = occ[key(tx, ty)];
        if (id && id !== ignoreId) return false;
      }
    }
    return true;
  }

  function handleBuyTap(sx, sy) {
    var w = screenToWorld(sx, sy);
    var tx = Math.floor(w.x);
    var ty = Math.floor(w.y);
    if (placing) {
      if (!canPlace(placing, tx, ty)) {
        toast("Kan ikke plassere her.");
        return;
      }
      var def = CATALOG[placing];
      if (state.money < def.price) {
        toast("Du har ikke råd.");
        return;
      }
      state.money -= def.price;
      state.objects.push(obj(placing, tx, ty));
      toast(def.name + " er på plass.");
      sfx(360, 0.1, "triangle", 0.04);
      placing = null;
      renderCatalog();
      save();
      refreshHud();
      return;
    }
    var o = objectAtTile(tx, ty);
    selectedObj = o;
    document.getElementById("btnSell").disabled = !o;
    if (o) {
      showMenu(sx, sy, CATALOG[o.type].name, [
        { icon: "✋", name: "Flytt", fn: function () { startMove(o); } },
        { icon: "💰", name: "Selg", fn: function () { sellObject(o); } }
      ]);
    }
  }

  function startMove(o) {
    hideMenu();
    selectedObj = o;
    placing = null;
    state.moving = o.id;
    toast("Trykk et nytt sted for å flytte " + CATALOG[o.type].name.toLowerCase() + ".");
  }

  function sellObject(o) {
    hideMenu();
    var def = CATALOG[o.type];
    var refund = Math.round((def.price || 120) * 0.5);
    state.money += refund;
    state.objects = state.objects.filter(function (x) { return x.id !== o.id; });
    selectedObj = null;
    document.getElementById("btnSell").disabled = true;
    toast("Solgte " + def.name.toLowerCase() + " for " + formatMoney(refund) + ".");
    save();
    refreshHud();
  }

  function renderCatalog() {
    var list = document.getElementById("catalogList");
    list.innerHTML = "";
    BUY_LIST.forEach(function (type) {
      var def = CATALOG[type];
      var b = document.createElement("button");
      b.type = "button";
      b.className = "catalog-item" + (placing === type ? " is-on" : "");
      b.innerHTML = '<span class="ico">' + def.icon + "</span><span><strong>" + def.name + "</strong><small>Komfort +" + def.comfort + "</small></span><span class=\"price\">" + formatMoney(def.price) + "</span>";
      b.addEventListener("click", function () {
        placing = type;
        state.moving = null;
        renderCatalog();
        toast("Trykk i huset for å plassere " + def.name.toLowerCase() + ".");
      });
      list.appendChild(b);
    });
  }

  function setMode(mode) {
    state.mode = mode;
    placing = null;
    selectedObj = null;
    state.moving = null;
    hideMenu();
    if (mode === "buy") renderCatalog();
    refreshHud();
  }

  function startGame(sim, fromSave) {
    if (fromSave) applySave(fromSave);
    else {
      state = newState(sim);
      state.simActor = makeActor(sim, 7, 3, false);
    }
    document.getElementById("startModal").hidden = true;
    running = true;
    resize();
    fitCamera();
    renderQueue();
    refreshHud();
    save();
    toast("Velkommen hjem, " + state.sim.name + "!");
  }

  function openStart(showContinue) {
    running = false;
    document.getElementById("startModal").hidden = false;
    document.getElementById("continueRow").hidden = !showContinue;
    drawCreatePreview();
  }

  var createSim = defaultSim();

  function drawCreatePreview() {
    pvctx.clearRect(0, 0, 96, 112);
    pvctx.fillStyle = "#1e3a2c";
    pvctx.fillRect(0, 0, 96, 112);
    drawMiniSim(pvctx, 48, 86, createSim, 1.5);
  }

  function buildCreator() {
    var hair = document.getElementById("hairStyles");
    HAIR_STYLES.forEach(function (h) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "hair-opt" + (createSim.hair === h.id ? " is-on" : "");
      b.textContent = h.name;
      b.addEventListener("click", function () {
        createSim.hair = h.id;
        refreshCreator();
      });
      hair.appendChild(b);
    });
    function swatches(el, colors, keyName) {
      colors.forEach(function (c) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "swatch" + (createSim[keyName] === c ? " is-on" : "");
        b.style.background = c;
        b.setAttribute("aria-label", c);
        b.addEventListener("click", function () {
          createSim[keyName] = c;
          refreshCreator();
        });
        el.appendChild(b);
      });
    }
    swatches(document.getElementById("hairColors"), HAIR_COLORS, "hairColor");
    swatches(document.getElementById("outfitColors"), OUTFITS, "outfit");
    swatches(document.getElementById("skinTones"), SKINS, "skin");
    var traits = document.getElementById("traitPicks");
    TRAITS.forEach(function (t) {
      var b = document.createElement("button");
      b.type = "button";
      b.textContent = t.name;
      b.dataset.trait = t.id;
      b.addEventListener("click", function () {
        var i = createSim.traits.indexOf(t.id);
        if (i !== -1) createSim.traits.splice(i, 1);
        else if (createSim.traits.length < 2) createSim.traits.push(t.id);
        refreshCreator();
      });
      traits.appendChild(b);
    });
    document.getElementById("namePresets").addEventListener("click", function (e) {
      var btn = e.target.closest("button");
      if (!btn) return;
      document.getElementById("nameInput").value = btn.getAttribute("data-name");
      createSim.name = btn.getAttribute("data-name");
      refreshCreator();
    });
    document.getElementById("nameInput").addEventListener("input", function () {
      createSim.name = this.value.trim() || "Nora";
    });
    refreshCreator();
  }

  function refreshCreator() {
    document.querySelectorAll("#hairStyles .hair-opt").forEach(function (b, i) {
      b.classList.toggle("is-on", HAIR_STYLES[i].id === createSim.hair);
    });
    function mark(el, keyName, colors) {
      Array.prototype.forEach.call(el.children, function (b, i) {
        b.classList.toggle("is-on", colors[i] === createSim[keyName]);
      });
    }
    mark(document.getElementById("hairColors"), "hairColor", HAIR_COLORS);
    mark(document.getElementById("outfitColors"), "outfit", OUTFITS);
    mark(document.getElementById("skinTones"), "skin", SKINS);
    document.querySelectorAll("#traitPicks button").forEach(function (b) {
      b.classList.toggle("is-on", createSim.traits.indexOf(b.dataset.trait) !== -1);
    });
    document.querySelectorAll("#namePresets button").forEach(function (b) {
      b.classList.toggle("is-on", b.getAttribute("data-name") === document.getElementById("nameInput").value);
    });
    document.getElementById("traitCount").textContent = createSim.traits.length + "/2";
    var blurbs = createSim.traits.map(function (id) {
      return TRAITS.filter(function (t) { return t.id === id; })[0].blurb;
    });
    document.getElementById("traitBlurb").textContent = blurbs.join(" ") || "Velg to trekk som former hverdagen.";
    drawCreatePreview();
  }

  function bindUi() {
    document.getElementById("btnStart").addEventListener("click", function () {
      createSim.name = document.getElementById("nameInput").value.trim() || "Nora";
      if (createSim.traits.length < 2) {
        createSim.traits = ["social", "foodie"];
      }
      startGame({
        name: createSim.name,
        hair: createSim.hair,
        hairColor: createSim.hairColor,
        outfit: createSim.outfit,
        skin: createSim.skin,
        traits: createSim.traits.slice()
      });
    });
    document.getElementById("btnQuick").addEventListener("click", function () {
      startGame(defaultSim());
    });
    document.getElementById("btnContinue").addEventListener("click", function () {
      var dump = loadSave();
      if (dump) startGame(null, dump);
    });
    document.getElementById("btnPause").addEventListener("click", function () {
      if (!state) return;
      state.paused = !state.paused;
      refreshHud();
    });
    document.querySelectorAll(".spd[data-speed]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (!state) return;
        state.speed = +b.getAttribute("data-speed");
        state.paused = false;
        refreshHud();
      });
    });
    document.getElementById("btnLive").addEventListener("click", function () { if (state) setMode("live"); });
    document.getElementById("btnBuy").addEventListener("click", function () { if (state) setMode("buy"); });
    document.getElementById("btnMute").addEventListener("click", function () {
      if (!state) return;
      state.muted = !state.muted;
      refreshHud();
      save();
    });
    document.getElementById("btnNew").addEventListener("click", function () {
      if (confirm("Starte et nytt spill? Lagret fremgang blir overskrevet.")) {
        try { localStorage.removeItem(SAVE_KEY); } catch (e) {}
        openStart(false);
      }
    });
    document.getElementById("btnWork").addEventListener("click", function () { if (state) doWorkShift(); });
    document.getElementById("btnInvite").addEventListener("click", function () { if (state) inviteNeighbor(); });
    document.getElementById("btnFit").addEventListener("click", function () { fitCamera(); });
    document.getElementById("btnSell").addEventListener("click", function () {
      if (selectedObj) sellObject(selectedObj);
    });
    document.getElementById("btnCancelPlace").addEventListener("click", function () {
      placing = null;
      state.moving = null;
      renderCatalog();
    });

    canvas.addEventListener("pointerdown", function (e) {
      canvas.setPointerCapture(e.pointerId);
      pointer.down = true;
      pointer.moved = false;
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.lx = e.clientX;
      pointer.ly = e.clientY;
      pointer.pan = true;
    });
    canvas.addEventListener("pointermove", function (e) {
      var rect = canvas.getBoundingClientRect();
      var sx = e.clientX - rect.left;
      var sy = e.clientY - rect.top;
      var w = screenToWorld(sx, sy);
      hoverTile = { x: Math.floor(w.x), y: Math.floor(w.y) };
      if (!pointer.down) return;
      var dx = e.clientX - pointer.lx;
      var dy = e.clientY - pointer.ly;
      if (Math.abs(e.clientX - pointer.x) + Math.abs(e.clientY - pointer.y) > 8) pointer.moved = true;
      if (pointer.moved) {
        cam.x += dx / cam.zoom;
        cam.y += dy / cam.zoom;
      }
      pointer.lx = e.clientX;
      pointer.ly = e.clientY;
    });
    canvas.addEventListener("pointerup", function (e) {
      if (!pointer.down) return;
      pointer.down = false;
      if (!pointer.moved) {
        var rect = canvas.getBoundingClientRect();
        var sx = e.clientX - rect.left;
        var sy = e.clientY - rect.top;
        if (state && state.mode === "buy" && state.moving) {
          var w = screenToWorld(sx, sy);
          var tx = Math.floor(w.x);
          var ty = Math.floor(w.y);
          var o = state.objects.filter(function (x) { return x.id === state.moving; })[0];
          if (o && canPlace(o.type, tx, ty, o.id)) {
            o.x = tx; o.y = ty;
            toast("Flyttet " + CATALOG[o.type].name.toLowerCase() + ".");
            save();
          } else toast("Kan ikke flytte dit.");
          state.moving = null;
          return;
        }
        handleTap(sx, sy);
      }
    });
    canvas.addEventListener("wheel", function (e) {
      e.preventDefault();
      var z = cam.zoom * (e.deltaY > 0 ? 0.92 : 1.08);
      cam.zoom = clamp(z, cam.fit * 0.6, cam.fit * 2.4);
    }, { passive: false });

    var pinchStart = 0;
    var zoomStart = 1;
    canvas.addEventListener("touchstart", function (e) {
      if (e.touches.length === 2) {
        var a = e.touches[0], b = e.touches[1];
        pinchStart = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
        zoomStart = cam.zoom;
      }
    }, { passive: true });
    canvas.addEventListener("touchmove", function (e) {
      if (e.touches.length === 2 && pinchStart) {
        var a = e.touches[0], b = e.touches[1];
        var d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
        cam.zoom = clamp(zoomStart * (d / pinchStart), cam.fit * 0.6, cam.fit * 2.4);
      }
    }, { passive: true });

    window.addEventListener("resize", function () {
      resize();
      fitCamera();
    });
    document.addEventListener("click", function (e) {
      if (!e.target.closest("#actionMenu") && !e.target.closest("#world")) hideMenu();
    });
  }

  function loop(ts) {
    requestAnimationFrame(loop);
    if (!running || !state) return;
    var dt = Math.min(0.05, (ts - lastTs) / 1000 || 0.016);
    lastTs = ts;
    var gameMins = 0;
    if (!state.paused) {
      gameMins = dt * 1.6 * state.speed;
      decayNeeds(gameMins);
      advanceTime(gameMins);
      maybeVisit();
      checkConsequences();
    }
    startNextAction();
    updateActor(state.simActor, dt, gameMins);
    updateNpcs(dt, gameMins);
    drawWorld();
    uiTick += dt;
    if (uiTick > 0.2) {
      uiTick = 0;
      refreshHud();
    }
    if (toastTimer > 0) {
      toastTimer -= dt;
      if (toastTimer <= 0) document.getElementById("toast").hidden = true;
    }
    if (!state.paused && Math.floor(ts / 4000) !== Math.floor((ts - dt * 1000) / 4000)) save();
  }

  function boot() {
    buildCreator();
    bindUi();
    resize();
    var dump = loadSave();
    openStart(!!dump);
    requestAnimationFrame(loop);
  }

  window.SimLiv = {
    getState: function () { return state; },
    startQuick: function () { startGame(defaultSim()); },
    enqueueObjectAction: enqueueObjectAction,
    setMode: setMode,
    placeCatalog: function (type, x, y) {
      placing = type;
      handleBuyTap.apply(null, (function () {
        var s = worldToScreen(x + 0.5, y + 0.5);
        return [s.x, s.y];
      })());
    },
    inviteNeighbor: inviteNeighbor,
    tickNeeds: function (mins) { decayNeeds(mins); refreshHud(); },
    findObject: function (type) {
      return state.objects.filter(function (o) { return o.type === type; })[0];
    },
    handleTapWorld: function (x, y) {
      var s = worldToScreen(x + 0.5, y + 0.5);
      handleTap(s.x, s.y);
    }
  };

  boot();
})();
