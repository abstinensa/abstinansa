import { SimWorld } from "./world.js";
import {
  PEOPLE, SOCIAL_CATS, friendTitle, romanceTitle, romanceMilestone, npcLine, followLine,
  playerReplies, findAction, personById, BABY_NAMES
} from "./social.js";
import {
  defaultBank, formatKr, renderBank, transfer, buyIndex, sellIndex,
  takeLoan, payLoan, advanceBankDay, applyDilemma, DILEMMAS, taxOf, grossShift
} from "./bank.js";

const SAVE_KEY = "simliv-save-v3";
const SAVE_KEY_V2 = "simliv-save-v2";
const PROFILE_KEY = "simliv-profiles-v1";
const ACTIVE_PROFILE_KEY = "simliv-active-profile";
const NEED_KEYS = ["hunger", "energy", "social", "fun", "hygiene", "bladder"];
const NEED_LABELS = {
  hunger: "Sult", energy: "Energi", social: "Sosialt", fun: "Moro", hygiene: "Hygiene", bladder: "Blære"
};
const SHEET_IDS = {
  convo: "convoPanel",
  buy: "catalog",
  bank: "bankSheet",
  needs: "needsSheet",
  actions: "actionsSheet",
  talk: "talkSheet",
  menu: "menuSheet",
  cam: "camSheet",
  social: "actionMenu",
  object: "actionMenu",
  family: "familySheet",
  baby: "babySheet",
  wedding: "weddingSheet",
  profile: "profileSheet"
};
const NEED_THOUGHTS = {
  hunger: "Jeg er skikkelig sulten…",
  energy: "Jeg må sove snart…",
  social: "Jeg savner noen å snakke med.",
  fun: "Jeg kjeder meg.",
  hygiene: "Jeg burde dusje.",
  bladder: "Jeg må på do!"
};
const TRAITS = [
  { id: "ambitious", name: "Ambisiøs", blurb: "Jobber hardere og tjener mer, men blir fortere sliten." },
  { id: "social", name: "Sosial", blurb: "Elsker selskap. Sosiale handlinger gir mer glede." },
  { id: "creative", name: "Kreativ", blurb: "Lesing, kunst og musikk fyller moro-baren ekstra." },
  { id: "foodie", name: "Matglad", blurb: "Mat smaker bedre og metter mer." },
  { id: "tidy", name: "Ryddig", blurb: "Hygiene synker saktere, og huset føles mer komfortabelt." }
];
const TINTS = ["#c45c6a", "#3d7a5a", "#3a5f9a", "#c9a227", "#6b4a8b", "#d4784a"];
const CAREERS = [
  { title: "Praktikant", pay: 90, needTech: 1, needChar: 1 },
  { title: "Assistent", pay: 140, needTech: 2, needChar: 2 },
  { title: "Konsulent", pay: 210, needTech: 4, needChar: 3 },
  { title: "Spesialist", pay: 300, needTech: 6, needChar: 4 },
  { title: "Leder", pay: 420, needTech: 8, needChar: 6 }
];

const CATALOG = {
  fridge: { name: "Kjøleskap", icon: "🧊", price: 0, w: 0.8, d: 0.75, comfort: 1 },
  stove: { name: "Komfyr", icon: "🍳", price: 0, w: 0.8, d: 0.7, comfort: 1 },
  coffee: { name: "Kaffemaskin", icon: "☕", price: 0, w: 0.4, d: 0.35, comfort: 1 },
  espresso: { name: "Espressomaskin", icon: "☕", price: 450, w: 0.4, d: 0.35, comfort: 3 },
  counter: { name: "Kjøkkenbenk", icon: "🪵", price: 0, w: 1.7, d: 0.7, comfort: 1 },
  bed: { name: "Seng", icon: "🛏️", price: 0, w: 2.45, d: 2.15, comfort: 2 },
  betterbed: { name: "Bedre seng", icon: "🛏️", price: 800, w: 2.45, d: 2.15, comfort: 6 },
  shower: { name: "Dusj", icon: "🚿", price: 0, w: 1.05, d: 1.05, comfort: 2 },
  toilet: { name: "Toalett", icon: "🚽", price: 0, w: 0.5, d: 0.6, comfort: 1 },
  sink: { name: "Vask", icon: "🚰", price: 0, w: 0.65, d: 0.5, comfort: 1 },
  hottub: { name: "Boblebad", icon: "🛁", price: 1500, w: 1.9, d: 1.9, comfort: 8 },
  sofa: { name: "Sofa", icon: "🛋️", price: 0, w: 2.15, d: 1.2, comfort: 3 },
  designsofa: { name: "Designsofa", icon: "🛋️", price: 650, w: 2.15, d: 1.2, comfort: 7 },
  tv: { name: "TV", icon: "📺", price: 0, w: 1.15, d: 0.5, comfort: 2 },
  bigtv: { name: "Stor TV", icon: "📺", price: 900, w: 1.6, d: 0.5, comfort: 5 },
  bookshelf: { name: "Bokhylle", icon: "📚", price: 220, w: 1.0, d: 0.4, comfort: 3 },
  desk: { name: "Skrivebord", icon: "🪑", price: 0, w: 1.3, d: 0.7, comfort: 1 },
  pc: { name: "PC", icon: "💻", price: 0, w: 0.7, d: 0.5, comfort: 2 },
  gamingpc: { name: "Gaming-PC", icon: "🖥️", price: 1200, w: 0.7, d: 0.5, comfort: 5 },
  plant: { name: "Plante", icon: "🪴", price: 80, w: 0.45, d: 0.45, comfort: 2 },
  grill: { name: "Utegrill", icon: "🔥", price: 0, w: 0.7, d: 0.7, comfort: 2 },
  art: { name: "Kunst", icon: "🖼️", price: 200, w: 0.8, d: 0.2, comfort: 4 },
  table: { name: "Spisebord", icon: "🍽️", price: 0, w: 1.6, d: 1.0, comfort: 2 },
  chair: { name: "Stol", icon: "🪑", price: 90, w: 0.5, d: 0.5, comfort: 1 },
  lamp: { name: "Lampe", icon: "💡", price: 120, w: 0.4, d: 0.4, comfort: 2 }
};

const BUY_LIST = ["betterbed", "espresso", "bigtv", "gamingpc", "designsofa", "hottub", "bookshelf", "plant", "art", "chair", "lamp"];

const ACTIONS = {
  fridge: [
    { id: "snack", name: "Ta en matbit", icon: "🥪", mins: 20, needs: { hunger: 28, fun: 4 }, skill: "cooking", xp: 4 },
    { id: "cook", name: "Lag mat", icon: "🍲", mins: 45, needs: { hunger: 55, fun: 8 }, skill: "cooking", xp: 12 }
  ],
  stove: [
    { id: "cook", name: "Lag mat", icon: "🍲", mins: 50, needs: { hunger: 60, fun: 10 }, skill: "cooking", xp: 14 },
    { id: "snack", name: "Stek noe raskt", icon: "🥞", mins: 25, needs: { hunger: 32, fun: 6 }, skill: "cooking", xp: 6 }
  ],
  coffee: [{ id: "espresso", name: "Drikk kaffe", icon: "☕", mins: 12, needs: { energy: 18, fun: 6, bladder: -8 }, move: "Drink" }],
  espresso: [{ id: "espresso", name: "Drikk espresso", icon: "☕", mins: 10, needs: { energy: 28, fun: 10, bladder: -10 }, move: "Drink" }],
  counter: [{ id: "cook", name: "Lage mat på benken", icon: "🥗", mins: 30, needs: { hunger: 36, fun: 6 }, skill: "cooking", xp: 8 }],
  bed: [
    { id: "sleep", name: "Sov", icon: "😴", mins: 420, needs: { energy: 90 }, sleep: true },
    { id: "nap", name: "Ta en lur", icon: "💤", mins: 90, needs: { energy: 35 }, sleep: true }
  ],
  betterbed: [
    { id: "sleep", name: "Sov godt", icon: "😴", mins: 390, needs: { energy: 100, fun: 8 }, sleep: true },
    { id: "nap", name: "Ta en lur", icon: "💤", mins: 80, needs: { energy: 42 }, sleep: true }
  ],
  shower: [{ id: "shower", name: "Dusj", icon: "🚿", mins: 30, needs: { hygiene: 80, fun: 6 } }],
  toilet: [{ id: "toilet", name: "Gå på do", icon: "🚽", mins: 12, needs: { bladder: 100 } }],
  sink: [{ id: "wash", name: "Vask hendene", icon: "🧼", mins: 8, needs: { hygiene: 18 } }],
  hottub: [{ id: "soak", name: "Bad i boblebad", icon: "🛁", mins: 40, needs: { hygiene: 50, fun: 30, energy: 10, social: 4 } }],
  sofa: [
    { id: "relax", name: "Slapp av", icon: "😌", mins: 30, needs: { energy: 16, fun: 12 } },
    { id: "tv", name: "Se på TV", icon: "📺", mins: 40, needs: { fun: 28, energy: 6 } }
  ],
  designsofa: [
    { id: "relax", name: "Slapp av", icon: "😌", mins: 30, needs: { energy: 22, fun: 18 } },
    { id: "tv", name: "Se på TV", icon: "📺", mins: 40, needs: { fun: 32, energy: 8 } }
  ],
  tv: [{ id: "tv", name: "Se på TV", icon: "📺", mins: 45, needs: { fun: 34, energy: 4 } }],
  bigtv: [{ id: "tv", name: "Se på stor TV", icon: "📺", mins: 45, needs: { fun: 46, energy: 6 } }],
  bookshelf: [{ id: "read", name: "Les bok", icon: "📖", mins: 40, needs: { fun: 26, energy: 4 }, skill: "charisma", xp: 6 }],
  desk: [
    { id: "work", name: "Jobb hjemmefra", icon: "💼", mins: 70, needs: { energy: -18, fun: -8, hunger: -8 }, pay: true, skill: "tech", xp: 10 },
    { id: "chat", name: "Chat med venner", icon: "💬", mins: 30, needs: { social: 28, fun: 10 }, skill: "charisma", xp: 8 }
  ],
  pc: [
    { id: "work", name: "Jobb hjemmefra", icon: "💼", mins: 70, needs: { energy: -18, fun: -8, hunger: -8 }, pay: true, skill: "tech", xp: 12 },
    { id: "game", name: "Spill spill", icon: "🎮", mins: 40, needs: { fun: 36, energy: -6 }, skill: "tech", xp: 8 },
    { id: "bank", name: "Åpne SimBanken", icon: "🏦", mins: 8, bank: true }
  ],
  gamingpc: [
    { id: "work", name: "Jobb hjemmefra", icon: "💼", mins: 65, needs: { energy: -16, fun: -4, hunger: -8 }, pay: true, skill: "tech", xp: 14 },
    { id: "game", name: "Spill spill", icon: "🎮", mins: 40, needs: { fun: 50, energy: -4 }, skill: "tech", xp: 10 },
    { id: "bank", name: "Åpne SimBanken", icon: "🏦", mins: 8, bank: true }
  ],
  plant: [{ id: "garden", name: "Stell planten", icon: "🌱", mins: 18, needs: { fun: 14, hygiene: -4 } }],
  grill: [
    { id: "grill", name: "Grill middag", icon: "🔥", mins: 40, needs: { hunger: 48, fun: 14 }, skill: "cooking", xp: 10 },
    { id: "invite", name: "Inviter nabo", icon: "👋", mins: 8, invite: true }
  ],
  art: [{ id: "admire", name: "Beundre kunst", icon: "🖼️", mins: 18, needs: { fun: 22 } }],
  table: [{ id: "eat", name: "Spis ved bordet", icon: "🍽️", mins: 25, needs: { hunger: 30, social: 6, fun: 6 } }],
  chair: [{ id: "sit", name: "Sitt ned", icon: "🪑", mins: 16, needs: { energy: 10, fun: 4 } }],
  lamp: [{ id: "light", name: "Nyt lyset", icon: "💡", mins: 10, needs: { fun: 8, energy: 4 } }]
};

const canvas = document.getElementById("world");
const world = new SimWorld(canvas);
const portrait = document.getElementById("portrait");
const portraitM = document.getElementById("portraitM");
const portraitSheet = document.getElementById("portraitSheet");
const talkPortrait = document.getElementById("talkPortrait");

let state = null;
let running = false;
let lastTs = 0;
let toastTimer = 0;
let uiTick = 0;
let placing = null;
let selectedObj = null;
let audioCtx = null;
let objSeq = 1;
let convo = null;
let weddingKiss = null;
let birthReady = false;
let pointer = { down: false, x: 0, y: 0, t: 0, moved: false };
let createSim = defaultSim();
let activeSheet = null;
let rippleTimer = 0;
let bankVisit = false;
const BANK_SPOT = { x: 10.05, z: 11.72 };
const ADVISOR_SPOT = { x: 10.05, z: 12.55 };

function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function snap(v) { return Math.round(v * 2) / 2; }

function defaultSim() {
  return { name: "Nora", model: "nora", tint: "#c45c6a", traits: ["social", "foodie"] };
}

function defaultObjects() {
  return [
    obj("fridge", 0.7, 0.7),
    obj("stove", 0.7, 2.0),
    obj("counter", 2.4, 0.55),
    obj("coffee", 3.6, 0.55),
    obj("table", 3.3, 2.8),
    obj("chair", 3.3, 2.1),
    obj("chair", 3.3, 3.5),
    obj("sofa", 8.3, 2.6, Math.PI),
    obj("tv", 8.4, 0.55),
    obj("bookshelf", 11.3, 1.4),
    obj("lamp", 10.6, 3.4),
    obj("toilet", 0.7, 5.3),
    obj("sink", 0.7, 6.5),
    obj("shower", 2.2, 7.6),
    obj("bed", 5.5, 7.2),
    obj("desk", 9.3, 7.6),
    obj("pc", 9.3, 7.15),
    obj("plant", 1.4, 11.4),
    obj("grill", 6.4, 11.6),
    obj("plant", 11.2, 12.2)
  ];
}

function obj(type, x, z, rot = 0) {
  return { id: "o" + (objSeq++), type, x, z, rot };
}

function defaultRel() {
  const rel = {};
  PEOPLE.forEach((p) => {
    if (p.id === "nora") return;
    rel[p.id] = { friend: 16 + Math.floor(Math.random() * 8), romance: 4 };
  });
  rel.henrik = { friend: 22, romance: 6 };
  rel.maja = { friend: 28, romance: 8 };
  rel.ingrid = { friend: 20, romance: 5 };
  rel.karoline = { friend: 18, romance: 4 };
  return rel;
}

function ensureRelPeople() {
  if (!state.rel) state.rel = defaultRel();
  PEOPLE.forEach((p) => {
    if (p.id === "nora") return;
    if (!state.rel[p.id]) state.rel[p.id] = { friend: 16, romance: 4 };
  });
}

function newState(sim) {
  objSeq = 1;
  return {
    sim,
    needs: { hunger: 72, energy: 80, social: 64, fun: 68, hygiene: 76, bladder: 82 },
    money: 1800,
    day: 1,
    minutes: 8 * 60,
    speed: 1,
    paused: false,
    mode: "live",
    skills: { cooking: 1, tech: 1, charisma: 1, economy: 1 },
    xp: { cooking: 0, tech: 0, charisma: 0, economy: 0 },
    career: 0,
    rel: defaultRel(),
    objects: defaultObjects(),
    queue: [],
    muted: false,
    workDoneDay: 0,
    bank: defaultBank(),
    actors: [],
    family: defaultFamily()
  };
}

function defaultFamily() {
  return {
    partnerId: null,
    status: "single",
    weddingStyle: null,
    baby: null,
    pregnancy: null
  };
}

const PREG_MINUTES = 1.25 * 24 * 60;

function displayName(name) {
  return name === "Henrik" ? "Einar" : name;
}

function migrateSave(dump) {
  if (!dump) return dump;
  if (dump.sim && dump.sim.name === "Henrik") dump.sim.name = "Einar";
  if (dump.family && dump.family.baby && dump.family.baby.name === "Henrik") dump.family.baby.name = "Einar";
  return dump;
}

function isMobile() {
  return window.innerWidth <= 768;
}

function closeAllSheets() {
  Object.keys(SHEET_IDS).forEach((k) => {
    const el = document.getElementById(SHEET_IDS[k]);
    if (el) el.hidden = true;
  });
  document.getElementById("actionMenu").hidden = true;
  activeSheet = null;
  document.querySelectorAll(".dock-btn").forEach((b) => b.classList.remove("is-on"));
}

function openSheet(name) {
  if (name !== "convo" && convo) {
    applyConvoGain();
    endConversation(true);
  }
  if (name !== "buy" && state && state.mode === "buy" && !placing) {
    state.mode = "live";
  }
  closeAllSheets();
  if (name === "talk") renderTalkList();
  const id = SHEET_IDS[name];
  const el = id && document.getElementById(id);
  if (el) el.hidden = false;
  activeSheet = name;
  const dockMap = { actions: "btnActions", talk: "btnTalk", bank: "btnBank", buy: "btnBuyM", needs: "btnMore", menu: "btnMore" };
  const dockId = dockMap[name];
  if (dockId) document.getElementById(dockId).classList.add("is-on");
}

function showWalkRipple(sx, sy) {
  const layer = document.getElementById("stageWrap");
  const rect = layer.getBoundingClientRect();
  const el = document.getElementById("walkRipple");
  el.hidden = false;
  el.style.left = (sx - rect.left) + "px";
  el.style.top = (sy - rect.top) + "px";
  rippleTimer = 0.7;
}

function hasTrait(id) {
  return state && state.sim.traits.indexOf(id) !== -1;
}

function occupyList() {
  return state.objects.map((o) => {
    const d = CATALOG[o.type];
    return { id: o.id, x: o.x, z: o.z, w: d.w, d: d.d };
  });
}

function blocked(x, z, ignoreId) {
  if (x < 0.35 || z < 0.35 || x > 11.65 || z > 13.6) return true;
  const occ = occupyList();
  for (const o of occ) {
    if (o.id === ignoreId) continue;
    if (Math.abs(x - o.x) < o.w / 2 + 0.18 && Math.abs(z - o.z) < o.d / 2 + 0.18) return true;
  }
  return false;
}

function findPath(sx, sz, tx, tz) {
  const step = 0.5;
  const start = { x: snap(sx), z: snap(sz) };
  const goal = { x: snap(tx), z: snap(tz) };
  const key = (p) => p.x.toFixed(1) + "," + p.z.toFixed(1);
  const open = [{ ...start, g: 0, f: 0 }];
  const came = {};
  const gScore = { [key(start)]: 0 };
  const seen = {};
  const dirs = [[step, 0], [-step, 0], [0, step], [0, -step]];
  while (open.length) {
    open.sort((a, b) => a.f - b.f);
    const cur = open.shift();
    const ck = key(cur);
    if (seen[ck]) continue;
    seen[ck] = true;
    if (Math.hypot(cur.x - goal.x, cur.z - goal.z) < 0.3) {
      const path = [{ x: cur.x, z: cur.z }];
      let k = ck;
      while (came[k]) {
        k = came[k];
        path.push({ x: +k.split(",")[0], z: +k.split(",")[1] });
      }
      path.reverse();
      return path;
    }
    dirs.forEach(([dx, dz]) => {
      const n = { x: snap(cur.x + dx), z: snap(cur.z + dz) };
      if (blocked(n.x, n.z) && Math.hypot(n.x - goal.x, n.z - goal.z) > 0.4) return;
      const nk = key(n);
      const g = cur.g + 1;
      if (gScore[nk] == null || g < gScore[nk]) {
        gScore[nk] = g;
        came[nk] = ck;
        open.push({ ...n, g, f: g + Math.hypot(n.x - goal.x, n.z - goal.z) });
      }
    });
  }
  return [{ x: tx, z: tz }];
}

function moodValue() {
  let s = 0;
  NEED_KEYS.forEach((k) => { s += state.needs[k]; });
  let m = s / NEED_KEYS.length;
  if (hasTrait("tidy")) m += 3;
  return clamp(m, 0, 100);
}

function moodName(m) {
  if (m >= 78) return "Strålende";
  if (m >= 60) return "Fornøyd";
  if (m >= 42) return "Helt grei";
  if (m >= 25) return "Gretten";
  return "Elendig";
}

function periodName(mins) {
  const h = Math.floor(mins / 60) % 24;
  if (h >= 6 && h < 10) return "Morgen";
  if (h >= 10 && h < 17) return "Dag";
  if (h >= 17 && h < 21) return "Kveld";
  return "Natt";
}

function formatTime(mins) {
  const h = Math.floor(mins / 60) % 24;
  const m = Math.floor(mins % 60);
  return (h < 10 ? "0" : "") + h + ":" + (m < 10 ? "0" : "") + m;
}

function formatMoney(n) {
  return formatKr(n);
}

function toast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.hidden = false;
  toastTimer = 2.6;
}

function floatText(text, kind) {
  const el = document.createElement("div");
  el.className = "float-pop " + (kind || "");
  el.textContent = text;
  document.getElementById("stageWrap").appendChild(el);
  setTimeout(() => el.remove(), 1600);
}

function sfx(freq, dur) {
  if (state && state.muted) return;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  if (!audioCtx) audioCtx = new AC();
  if (audioCtx.state === "suspended") audioCtx.resume();
  const o = audioCtx.createOscillator();
  const g = audioCtx.createGain();
  o.frequency.value = freq;
  g.gain.value = 0.035;
  o.connect(g); g.connect(audioCtx.destination);
  o.start();
  g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + dur);
  o.stop(audioCtx.currentTime + dur);
}

function profileSaveKey(id) {
  return SAVE_KEY + ":" + id;
}

function readProfiles() {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list : [];
  } catch (e) { return []; }
}

function writeProfiles(list) {
  localStorage.setItem(PROFILE_KEY, JSON.stringify(list));
}

function activeProfileId() {
  return localStorage.getItem(ACTIVE_PROFILE_KEY) || "";
}

function setActiveProfile(id) {
  localStorage.setItem(ACTIVE_PROFILE_KEY, id);
}

function migrateProfiles() {
  const profiles = readProfiles();
  if (profiles.length) return;
  try {
    const raw = localStorage.getItem(SAVE_KEY) || localStorage.getItem(SAVE_KEY_V2);
    if (!raw) return;
    const dump = JSON.parse(raw);
    const name = (dump.sim && dump.sim.name) || "Spiller";
    const id = "p" + Date.now().toString(36);
    writeProfiles([{ id, name, updated: Date.now() }]);
    setActiveProfile(id);
    localStorage.setItem(profileSaveKey(id), raw);
  } catch (e) {}
}

function upsertProfile(name) {
  const clean = (name || "").trim().slice(0, 16) || "Spiller";
  const profiles = readProfiles();
  let found = profiles.find((p) => p.name.toLowerCase() === clean.toLowerCase());
  if (!found) {
    found = { id: "p" + Date.now().toString(36), name: clean, updated: Date.now() };
    profiles.push(found);
  } else {
    found.updated = Date.now();
  }
  writeProfiles(profiles);
  setActiveProfile(found.id);
  return found;
}

function exportSaveCode() {
  const id = activeProfileId();
  const profiles = readProfiles();
  const profile = profiles.find((p) => p.id === id) || { id, name: (state && state.sim && state.sim.name) || "Spiller" };
  const raw = (id && localStorage.getItem(profileSaveKey(id))) || localStorage.getItem(SAVE_KEY) || "";
  if (!raw) return "";
  const payload = JSON.stringify({ v: 1, profile: { name: profile.name }, save: JSON.parse(raw) });
  return "SIMLIV1." + btoa(unescape(encodeURIComponent(payload)));
}

function importSaveCode(code) {
  const text = (code || "").trim();
  if (!text.startsWith("SIMLIV1.")) throw new Error("Ugyldig lagringskode");
  const json = decodeURIComponent(escape(atob(text.slice(8))));
  const payload = JSON.parse(json);
  if (!payload || !payload.save) throw new Error("Ugyldig lagringskode");
  const profile = upsertProfile((payload.profile && payload.profile.name) || "Spiller");
  localStorage.setItem(profileSaveKey(profile.id), JSON.stringify(payload.save));
  return profile;
}

function save() {
  if (!state) return;
  try {
    const blob = JSON.stringify({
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
      workDoneDay: state.workDoneDay,
      bank: state.bank,
      family: state.family,
      objSeq
    });
    let id = activeProfileId();
    if (!id) {
      const profile = upsertProfile(state.sim && state.sim.name);
      id = profile.id;
    } else {
      const profiles = readProfiles();
      const current = profiles.find((p) => p.id === id);
      if (current) {
        current.updated = Date.now();
        if (state.sim && state.sim.name) current.name = state.sim.name;
        writeProfiles(profiles);
      }
    }
    localStorage.setItem(profileSaveKey(id), blob);
    localStorage.setItem(SAVE_KEY, blob);
  } catch (e) {}
}

function loadSave() {
  try {
    migrateProfiles();
    const id = activeProfileId();
    const raw = (id && localStorage.getItem(profileSaveKey(id))) || localStorage.getItem(SAVE_KEY) || localStorage.getItem(SAVE_KEY_V2);
    return raw ? migrateSave(JSON.parse(raw)) : null;
  } catch (e) { return null; }
}

function playerActor() {
  return state.actors.find((a) => a.player);
}

function actorById(id) {
  return state.actors.find((a) => a.id === id);
}

function makeActor(person, x, z, player) {
  return {
    id: person.id,
    name: displayName(person.name),
    model: person.model,
    personality: person.personality,
    tint: person.tint,
    x, z, rot: 0,
    path: [],
    player: !!player,
    move: "Idle",
    expression: "Smile",
    speech: null,
    wander: 8 + Math.random() * 10,
    kissT: 0,
    kissTilt: 1,
    pregnancy: 0,
    pregPose: 0,
    bellyFeel: 0,
    bellyReach: false
  };
}

function say(actor, text, t = 3.4) {
  actor.speech = { text, t };
}

async function spawnCast() {
  const simPerson = personById(state.sim.model) || PEOPLE[0];
  const player = makeActor({
    ...simPerson,
    id: "player",
    name: state.sim.name,
    model: state.sim.model,
    tint: state.sim.tint
  }, 7.2, 3.1, true);
  state.actors = [player];
  await world.spawnPerson({ id: "player", model: player.model, x: player.x, z: player.z, tint: player.tint });

  const starters = [
    { id: "henrik", x: 8.8, z: 3.3 },
    { id: "maja", x: 4.2, z: 3.4 },
    { id: "ingrid", x: 6.4, z: 6.6 },
    { id: "karoline", x: 9.5, z: 6.3 }
  ];
  for (const s of starters) {
    if (state.sim.model === s.id) continue;
    const def = personById(s.id);
    const actor = makeActor(def, s.x, s.z, false);
    state.actors.push(actor);
    await world.spawnPerson({ id: def.id, model: def.model, x: s.x, z: s.z, tint: def.tint });
  }
  await spawnAdvisor();
  world.setFurniture(state.objects);
}

async function spawnAdvisor() {
  if (actorById("arve")) return;
  const actor = makeActor({
    id: "arve",
    name: "Arve",
    model: "jonas",
    personality: "calm",
    tint: "#1aa38a"
  }, ADVISOR_SPOT.x, ADVISOR_SPOT.z, false);
  actor.wander = 9999;
  state.actors.push(actor);
  await world.spawnPerson({ id: "arve", model: "jonas", x: actor.x, z: actor.z, tint: actor.tint });
}

function applyNeeds(delta, scale = 1) {
  Object.keys(delta || {}).forEach((k) => {
    let v = delta[k] * scale;
    if (k === "hunger" && hasTrait("foodie") && v > 0) v *= 1.2;
    if (k === "social" && hasTrait("social") && v > 0) v *= 1.2;
    if (k === "fun" && hasTrait("creative") && v > 0) v *= 1.15;
    state.needs[k] = clamp(state.needs[k] + v, 0, 100);
  });
}

function decayNeeds(gameMins) {
  const h = gameMins / 60;
  const sleeping = playerActor() && playerActor().action && playerActor().action.sleep;
  state.needs.hunger = clamp(state.needs.hunger - 5.2 * h, 0, 100);
  state.needs.energy = clamp(state.needs.energy - (sleeping ? 0 : (hasTrait("ambitious") ? 4.6 : 3.8) * h), 0, 100);
  state.needs.social = clamp(state.needs.social - (hasTrait("social") ? 5.4 : 4.2) * h, 0, 100);
  state.needs.fun = clamp(state.needs.fun - 4.4 * h, 0, 100);
  state.needs.hygiene = clamp(state.needs.hygiene - (hasTrait("tidy") ? 2.2 : 3.2) * h, 0, 100);
  state.needs.bladder = clamp(state.needs.bladder - 6.0 * h, 0, 100);
  if (state.family && state.family.pregnancy) {
    const tri = pregnancyTrimester(state.family.pregnancy);
    state.needs.hunger = clamp(state.needs.hunger - (tri >= 2 ? 2.4 : 1.6) * h, 0, 100);
    state.needs.bladder = clamp(state.needs.bladder - (tri >= 2 ? 2.8 : 1.8) * h, 0, 100);
    if (tri >= 2) state.needs.energy = clamp(state.needs.energy - 0.8 * h, 0, 100);
  }
}

function addXp(skill, amount) {
  if (!skill) return;
  state.xp[skill] += amount;
  let need = state.skills[skill] * 28;
  while (state.xp[skill] >= need && state.skills[skill] < 10) {
    state.xp[skill] -= need;
    state.skills[skill] += 1;
    need = state.skills[skill] * 28;
    const names = { cooking: "Matlaging", tech: "Teknologi", charisma: "Karisma", economy: "Økonomi" };
    toast((names[skill] || skill) + " er nå nivå " + state.skills[skill] + "!");
  }
  maybePromote();
}

function maybePromote() {
  const next = CAREERS[state.career + 1];
  if (!next) return;
  if (state.skills.tech >= next.needTech && state.skills.charisma >= next.needChar) {
    state.career += 1;
    toast("Forfremmelse! Du er nå " + CAREERS[state.career].title + ".");
  }
}

function enqueueObjectAction(objId, actionId) {
  const o = state.objects.find((x) => x.id === objId);
  if (!o) return;
  const act = (ACTIONS[o.type] || []).find((a) => a.id === actionId);
  if (!act) return;
  if (state.queue.length >= 6) { toast("Køen er full."); return; }
  state.queue.push({ kind: "object", objId, actionId, icon: act.icon, name: act.name });
  renderQueue();
  hideMenu();
}

function walkTo(actor, x, z) {
  const path = findPath(actor.x, actor.z, x, z);
  actor.path = path.length > 1 ? path.slice(1) : [{ x, z }];
  if (Math.hypot(actor.x - x, actor.z - z) < 0.08) actor.path = [];
}

function startNextAction() {
  const actor = playerActor();
  if (convo || weddingKiss) return;
  if (!state.queue.length || actor.action || actor.path.length || actor.pending) return;
  const item = state.queue[0];
  if (item.kind === "object") {
    const o = state.objects.find((x) => x.id === item.objId);
    if (!o) { state.queue.shift(); renderQueue(); return; }
    actor.pending = { item, x: o.x, z: o.z + 0.7 };
    walkTo(actor, o.x, o.z + 0.75);
  }
}

function beginPerform(actor) {
  const pending = actor.pending;
  actor.pending = null;
  if (!pending) return;
  const item = pending.item;
  const o = state.objects.find((x) => x.id === item.objId);
  const act = o && (ACTIONS[o.type] || []).find((a) => a.id === item.actionId);
  if (!o || !act) { state.queue.shift(); renderQueue(); return; }
  if (act.invite) {
    inviteNeighbor();
    state.queue.shift();
    renderQueue();
    return;
  }
  if (act.bank) {
    openBank("konto");
    state.queue.shift();
    renderQueue();
    return;
  }
  actor.action = { ...act, left: act.mins, bedId: o.id };
  actor.move = act.move || (act.sleep ? "Idle" : "Idle");
  actor.expression = act.sleep ? "Sleep" : "Smile";
  if (act.sleep) lieInBed(actor, o);
  sfx(300, 0.1);
}

function lieInBed(actor, bed) {
  actor.lying = true;
  actor.waking = false;
  actor.lieT = 0;
  actor.bedId = bed.id;
  actor.standX = bed.x;
  actor.standZ = bed.z + 1.2;
  actor.x = bed.x;
  actor.z = bed.z + 0.18;
  actor.rot = (bed.rot || 0) + Math.PI;
  actor.expression = "Sleep";
  actor.zzz = 0.2;
  world.setBedTucked(bed.id, true);
}

function wakeFromBed(actor) {
  if (!actor || !actor.lying) return;
  actor.waking = true;
  actor.lying = false;
  if (actor.bedId) world.setBedTucked(actor.bedId, false);
}

function finishWake(actor) {
  actor.waking = false;
  actor.lieT = 0;
  actor.x = actor.standX != null ? actor.standX : actor.x;
  actor.z = actor.standZ != null ? actor.standZ : actor.z;
  actor.rot = 0;
  actor.expression = "Smile";
  actor.move = "Idle";
  actor.bedId = null;
}

function finishAction(actor) {
  const act = actor.action;
  actor.action = null;
  actor.move = "Idle";
  if (act && act.sleep) wakeFromBed(actor);
  if (!act) return;
  applyNeeds(act.needs || {});
  if (act.pay) {
    const gross = CAREERS[state.career].pay;
    const net = gross - taxOf(gross);
    state.money += net;
    toast("Nettolønn: " + formatMoney(net));
  }
  addXp(act.skill, act.xp || 0);
  state.queue.shift();
  renderQueue();
  save();
}

function conversationLocked(actor) {
  if (!actor) return false;
  if (weddingKiss && (actor.player || actor.id === weddingKiss.partnerId)) return true;
  if (!convo) return false;
  if (actor.player || actor.id === convo.npcId) return true;
  return false;
}

function updateActor(actor, dt, gameMins) {
  if (actor.speech) {
    actor.speech.t -= dt;
    if (actor.speech.t <= 0) actor.speech = null;
  }
  if (conversationLocked(actor) && ((convo && !convo.waitingWalk) || weddingKiss)) {
    actor.path = [];
    return;
  }
  if (actor.path.length) {
    actor.move = "Walk";
    const next = actor.path[0];
    const pregSlow = actor.player && state.family && state.family.pregnancy ? 0.78 : 1;
    const spd = (state.paused ? 0 : 1.7 * (state.speed || 1) * pregSlow);
    const dx = next.x - actor.x;
    const dz = next.z - actor.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 0.05) {
      actor.x = next.x; actor.z = next.z;
      actor.path.shift();
    } else if (spd > 0) {
      const step = Math.min(dist, spd * dt);
      actor.x += (dx / dist) * step;
      actor.z += (dz / dist) * step;
      actor.rot = Math.atan2(dx, dz);
    }
    return;
  }
  if (actor.pending) beginPerform(actor);
  if (actor.lying || actor.waking) {
    const target = actor.waking ? 0 : 1;
    actor.lieT = actor.lieT || 0;
    actor.lieT += (target - actor.lieT) * Math.min(1, dt * 4.2);
    if (actor.waking && actor.lieT < 0.04) finishWake(actor);
    if (actor.lying) {
      actor.expression = "Sleep";
      actor.zzz = (actor.zzz || 0) - dt;
      if (actor.zzz <= 0) {
        actor.zzz = 1.15;
        world.spawnZzz(actor.x + 0.15, 1.15, actor.z - 0.55);
      }
    }
  }
  if (actor.action) {
    actor.move = actor.action.sleep ? "Idle" : (actor.action.move || "Idle");
    if (!state.paused) {
      actor.action.left -= gameMins;
      if (actor.action.sleep) state.needs.energy = clamp(state.needs.energy + gameMins * 0.22, 0, 100);
      if (actor.action.left <= 0) finishAction(actor);
    }
    return;
  }
  if (!convo) actor.move = "Idle";
}

function updateNpcs(dt, gameMins) {
  state.actors.filter((a) => !a.player).forEach((n) => {
    updateActor(n, dt, gameMins);
    if (convo && (convo.npcId === n.id)) return;
    if (n.id === "arve") return;
    if (weddingKiss) return;
    if (state.paused) return;
    n.wander -= gameMins;
    if (!n.path.length && n.wander <= 0) {
      n.wander = 18 + Math.random() * 28;
      const tx = 1.2 + Math.random() * 9.5;
      const tz = 1.2 + Math.random() * 10.5;
      if (!blocked(tx, tz)) walkTo(n, tx, tz);
    }
  });
}

function faceEachOther(a, b) {
  a.rot = Math.atan2(b.x - a.x, b.z - a.z);
  b.rot = Math.atan2(a.x - b.x, a.z - b.z);
}

function startKissMoment(player, npc) {
  if (!player || !npc) return;
  player.lean = 0; npc.lean = 0;
  player.kissTilt = 1; npc.kissTilt = -1;
  player.expression = "Kiss"; npc.expression = "Kiss";
  player.move = "Idle"; npc.move = "Idle";
  if (convo) {
    convo.kissing = true;
    convo.kissT = 0;
    convo.kissStarted = performance.now();
    convo.gap = 0.42;
  }
  world.setKissShot(true);
  document.getElementById("convoPanel").classList.add("kiss-shot");
  burstAtPair("hearts", 8);
  burstAtPair("pinkhearts", 6);
}

function kissAmount(t) {
  if (t < 0.55) return t / 0.55;
  if (t < 2.55) return 1;
  if (t < 3.25) return 1 - (t - 2.55) / 0.7;
  return 0;
}

function updateKissMoment(dt) {
  const player = playerActor();
  if (weddingKiss) {
    const partner = actorById(weddingKiss.partnerId);
    weddingKiss.t = (performance.now() - weddingKiss.started) / 1000;
    const amt = kissAmount(weddingKiss.t);
    if (player) player.kissT = amt;
    if (partner) partner.kissT = amt;
    if (player && partner) holdPairFacing(player, partner, 0.42);
    if (weddingKiss.t > 1.1 && !weddingKiss.hearts) {
      weddingKiss.hearts = true;
      world.burstFx(6.3, 1.7, 11.15, "hearts", 8);
      world.burstFx(6.3, 1.7, 11.15, "pinkhearts", 6);
    }
    if (weddingKiss.t >= 3.3) {
      if (player) { player.kissT = 0; player.expression = "Smile"; player.move = "Idle"; }
      if (partner) { partner.kissT = 0; partner.expression = "Smile"; partner.move = "Idle"; }
      world.setKissShot(false);
      weddingKiss = null;
    }
    return;
  }
  if (!convo || !convo.kissing) {
    if (player) player.kissT = 0;
    return;
  }
  const npc = actorById(convo.npcId);
  convo.kissT = (performance.now() - (convo.kissStarted || performance.now())) / 1000;
  const amt = window.SimLivHoldKiss ? 1 : kissAmount(convo.kissT);
  if (player) {
    player.kissT = amt;
    player.expression = amt > 0.2 ? "Kiss" : "Smile";
  }
  if (npc) {
    npc.kissT = amt;
    npc.expression = amt > 0.2 ? "Kiss" : "Smile";
  }
  if (!window.SimLivHoldKiss && convo.kissT >= 3.25) {
    convo.kissing = false;
    world.setKissShot(false);
    document.getElementById("convoPanel").classList.remove("kiss-shot");
    if (player) { player.kissT = 0; player.expression = "Smile"; player.move = "Talk"; }
    if (npc) { npc.kissT = 0; npc.expression = "Smile"; npc.move = "Talk"; }
  }
}

function relStatus(id) {
  if (!state.family) return "single";
  if (state.family.partnerId === id) return state.family.status;
  return "single";
}

function canHaveBaby(id) {
  const rel = relOf(id);
  const status = relStatus(id);
  if (state.family && state.family.baby) return false;
  if (state.family && state.family.pregnancy) return false;
  if (status === "married") return true;
  return rel.romance >= 75;
}

function actionLocked(act, npcId) {
  const rel = relOf(npcId);
  if (act.minFriend && rel.friend < act.minFriend) return "Vennskap " + act.minFriend;
  if (act.minRomance && rel.romance < act.minRomance) return "Romanse " + act.minRomance;
  if (act.needsEngaged && relStatus(npcId) !== "engaged" && relStatus(npcId) !== "married") return "forlovelse";
  if (act.needsBaby && !canHaveBaby(npcId)) return "Gift eller Romanse 75";
  if (act.needsPregnant && !(state.family && state.family.pregnancy)) return "graviditet";
  if (act.id === "baby" && state.family && state.family.pregnancy) return "allerede gravid";
  if (act.id === "wedding" && relStatus(npcId) === "married") return "allerede gift";
  return null;
}

function pairAxis(player, npc) {
  let dx = npc.x - player.x;
  let dz = npc.z - player.z;
  let len = Math.hypot(dx, dz);
  if (len < 0.08) {
    dx = 1;
    dz = 0;
    len = 1;
  }
  return { nx: dx / len, nz: dz / len };
}

function spotsAlong(mx, mz, nx, nz, gap) {
  const half = gap / 2;
  return {
    ax: mx - nx * half,
    az: mz - nz * half,
    bx: mx + nx * half,
    bz: mz + nz * half,
    mx, mz, gap
  };
}

function findMeetingPair(player, npc, close) {
  const gap = close ? 0.42 : 0.68;
  const axis = pairAxis(player, npc);
  const spots = [
    [(player.x + npc.x) / 2, (player.z + npc.z) / 2],
    [6.4, 3.7], [9.6, 3.6], [3.0, 3.1], [6.6, 5.7], [9.3, 6.2], [6.2, 11.0], [8.4, 11.2]
  ];
  for (const [mx, mz] of spots) {
    const pair = spotsAlong(mx, mz, axis.nx, axis.nz, gap);
    if (!blocked(pair.ax, pair.az) && !blocked(pair.bx, pair.bz) && !blocked(mx, mz)) return pair;
    const alt = spotsAlong(mx, mz, 1, 0, gap);
    if (!blocked(alt.ax, alt.az) && !blocked(alt.bx, alt.bz)) return alt;
    const altZ = spotsAlong(mx, mz, 0, 1, gap);
    if (!blocked(altZ.ax, altZ.az) && !blocked(altZ.bx, altZ.bz)) return altZ;
  }
  return spotsAlong(6.6, 11.0, 1, 0, gap);
}

function holdPairFacing(player, npc, gap) {
  if (!player || !npc) return;
  player.path = [];
  npc.path = [];
  if (gap) {
    const axis = pairAxis(player, npc);
    const mx = (player.x + npc.x) / 2;
    const mz = (player.z + npc.z) / 2;
    const pair = spotsAlong(mx, mz, axis.nx, axis.nz, gap);
    const snap = gap <= 0.46;
    const k = snap ? 1 : 0.18;
    player.x += (pair.ax - player.x) * k;
    player.z += (pair.az - player.z) * k;
    npc.x += (pair.bx - npc.x) * k;
    npc.z += (pair.bz - npc.z) * k;
  }
  player.embraceX = npc.x;
  player.embraceZ = npc.z;
  npc.embraceX = player.x;
  npc.embraceZ = player.z;
  faceEachOther(player, npc);
}

function burstAtPair(kind, count) {
  const p = playerActor();
  const n = convo ? actorById(convo.npcId) : null;
  const x = n ? (p.x + n.x) / 2 : p.x;
  const z = n ? (p.z + n.z) / 2 : p.z;
  world.burstFx(x, 1.7, z, kind, count || 8);
}

function reactTurn(replyId) {
  const npc = actorById(convo.npcId);
  const player = playerActor();
  if (!npc || !player) return;
  player.lean = 0;
  npc.lean = 0;
  player.bounce = false;
  npc.bounce = false;
  if (convo.actionId === "kiss" || replyId === "kiss") {
    startKissMoment(player, npc);
  } else if (convo.actionId === "belly") {
    player.bellyFeel = 1; npc.bellyFeel = 1;
    burstAtPair("hearts", 8);
  } else if (replyId === "laugh" || convo.act.anim === "Laugh") {
    player.move = "Laugh"; npc.move = "Laugh";
    player.expression = "Big laugh"; npc.expression = "Big laugh";
    burstAtPair("laugh", 4);
  } else if (replyId === "more") {
    player.move = "Talk"; npc.move = "Wave";
    burstAtPair("sparkle", 5);
  } else if (convo.cat.id === "romance") {
    player.move = "Talk"; npc.move = "Talk";
    player.expression = "Wink"; npc.expression = "Smile";
    burstAtPair("hearts", 5);
  } else if (convo.act.anim === "Cheer") {
    player.move = "Cheer"; npc.move = "Cheer";
    player.bounce = true; npc.bounce = true;
    burstAtPair("sparkle", 7);
  } else {
    player.move = "Talk"; npc.move = "Talk";
    burstAtPair("talk", 3);
  }
}

function relOf(id) {
  if (!state.rel[id]) state.rel[id] = { friend: 12, romance: 2 };
  return state.rel[id];
}

function openSocialMenu(npcId, sx, sy) {
  const npc = actorById(npcId);
  if (!npc || npc.player) return;
  const rel = relOf(npcId);
  const menu = document.getElementById("actionMenu");
  menu.innerHTML = "";
  const head = document.createElement("div");
  head.className = "social-head";
  head.innerHTML = "<strong>" + npc.name + "</strong><span>" + friendTitle(rel.friend) + " · " + romanceTitle(rel.romance, relStatus(npcId)) + "</span>";
  menu.appendChild(head);
  SOCIAL_CATS.forEach((cat) => {
    const wrap = document.createElement("div");
    wrap.className = "social-cat";
    wrap.innerHTML = "<h3>" + cat.name + "</h3>";
    cat.actions.forEach((act) => {
      if (act.needsPregnant && !(state.family && state.family.pregnancy)) return;
      if (act.id === "baby" && state.family && state.family.pregnancy) return;
      const lock = actionLocked(act, npcId);
      const b = document.createElement("button");
      b.type = "button";
      b.disabled = !!lock;
      b.textContent = lock ? act.name.replace(/ 💍| 💒| 👶/g, "") + " (krever " + lock + ")" : act.name;
      b.addEventListener("click", (ev) => {
        ev.stopPropagation();
        hideMenu();
        startConversation(npcId, act.id);
      });
      wrap.appendChild(b);
    });
    menu.appendChild(wrap);
  });
  openSheet("social");
  if (!isMobile()) {
    const rect = document.getElementById("stageWrap").getBoundingClientRect();
    const mw = Math.min(280, rect.width - 16);
    const mh = Math.min(rect.height - 16, 420);
    menu.style.left = Math.min(rect.width - mw - 8, Math.max(8, sx - 20)) + "px";
    menu.style.top = Math.min(rect.height - mh - 8, Math.max(8, sy - 20)) + "px";
  }
}

async function startConversation(npcId, actionId) {
  const found = findAction(actionId);
  const npc = actorById(npcId);
  const player = playerActor();
  if (!found || !npc || !player) return;
  const rel = relOf(npcId);
  const lock = actionLocked(found.act, npcId);
  if (lock) { toast("Låst opp ved " + lock + "."); return; }
  if (found.act.id === "wedding") { openWeddingSheet(npcId); return; }
  if (found.act.id === "baby") { openBabySheet(npcId); return; }

  player.path = [];
  npc.path = [];
  const close = found.act.id === "kiss" || found.act.id === "hands" || found.act.id === "belly";
  const spot = findMeetingPair(player, npc, close);
  walkTo(player, spot.ax, spot.az);
  walkTo(npc, spot.bx, spot.bz);

  convo = {
    npcId,
    actionId,
    cat: found.cat,
    act: found.act,
    turn: 0,
    waitingWalk: true,
    waitT: 0,
    spot,
    applied: false,
    kissT: 0,
    kissing: false,
    gap: close ? 0.42 : 0.68,
    waitStarted: performance.now()
  };
  openSheet("convo");
  document.getElementById("convoName").textContent = npc.name;
  document.getElementById("convoLog").innerHTML = "<p class='sys'>Dere går mot hverandre…</p>";
  document.getElementById("convoReplies").innerHTML = "";
  refreshRelBars();
  world.beginConversationShot("player", npcId);
  floatText("Samtale i gang", "good");
}

function beginTalk() {
  const npc = actorById(convo.npcId);
  const player = playerActor();
  const def = personById(convo.npcId);
  if (convo.spot) {
    player.x = convo.spot.ax; player.z = convo.spot.az;
    npc.x = convo.spot.bx; npc.z = convo.spot.bz;
  }
  world.syncPeople(state.actors, 0.016);
  faceEachOther(player, npc);
  player.move = convo.act.anim;
  npc.move = convo.act.anim === "Argue" ? "Argue" : convo.act.anim === "Laugh" ? "Laugh" : convo.act.anim === "Cheer" ? "Cheer" : "Talk";
  player.expression = convo.act.expr;
  npc.expression = convo.act.expr === "Angry" ? "Angry" : convo.act.expr === "Kiss" ? "Kiss" : "Smile";
  if (convo.actionId === "kiss") {
    startKissMoment(player, npc);
  } else if (convo.actionId === "belly") {
    player.bellyFeel = 1; npc.bellyFeel = 1;
    player.bellyReach = true; npc.bellyReach = false;
    player.expression = "Smile"; npc.expression = "Smile";
    burstAtPair("hearts", 10);
  } else if (convo.actionId === "tellpreg" || convo.actionId === "babynames") {
    player.move = "Cheer"; npc.move = "Cheer";
    player.expression = "Excited"; npc.expression = "Excited";
    player.bounce = true; npc.bounce = true;
    burstAtPair("hearts", 12);
  } else if (convo.actionId === "propose") {
    player.move = "Cheer"; npc.move = "Cheer";
    burstAtPair("sparkle", 10);
  } else {
    reactTurn("more");
  }
  const line = npcLine(def, convo.actionId, 0);
  const playerOpen = playerOpenLine(convo.act, state.sim.name);
  say(player, playerOpen, 3.2);
  setTimeout(() => say(npc, line, 4.2), 700);
  const log = document.getElementById("convoLog");
  log.innerHTML = "";
  addLog(state.sim.name, playerOpen, true);
  addLog(npc.name, line, false);
  convo.waitingWalk = false;
  convo.turn = 1;
  renderReplies();
  applyConvoGain();
  world.beginConversationShot("player", convo.npcId);
  world.frameConversation(true);
}

function playerOpenLine(act) {
  const map = {
    chat: "Hei! Har du tid til en prat?",
    day: "Hvordan har dagen din vært?",
    compliment: "Jeg må bare si at du er fin å være rundt.",
    dreams: "Hva drømmer du om, egentlig?",
    secret: "Kan jeg fortelle deg noe jeg ikke sier til alle?",
    plan: "Skal vi finne på noe sammen?",
    joke: "Vil du høre en vits?",
    gossip: "Har du hørt det siste fra nabolaget?",
    boss: "Du aner ikke hvordan sjefen min høres ut.",
    weather: "Været i dag er jo helt Norge.",
    flirt: "Jeg blir litt glad hver gang jeg ser deg.",
    looks: "Du ser skikkelig fin ut i dag.",
    dinner: "Har du lyst på middag sammen senere?",
    hands: "Kan jeg holde hånden din?",
    kiss: "Kan jeg kysse deg?",
    propose: "Vil du gifte deg med meg?",
    wedding: "Skal vi gifte oss i dag?",
    baby: "Skal vi prøve å få barn sammen?",
    tellpreg: "Jeg må fortelle deg noe fint… jeg er gravid!",
    belly: "Vil du kjenne på magen?",
    babynames: "Har du tenkt på babynavn?",
    future: "Hva ser du for deg fremover?",
    advice: "Kan jeg spørre deg om råd?",
    life: "Hva tenker du egentlig om livet?",
    travel: "Skal vi planlegge en reise?",
    tease: "Du er litt rar. På en god måte.",
    argue: "Jeg er faktisk irritert på deg.",
    sharp: "Det der var ikke særlig gjennomtenkt.",
    sorry: "Unnskyld. Jeg mente det ikke sånn."
  };
  return map[act.id] || "Hei!";
}

function addLog(who, text, mine) {
  const p = document.createElement("p");
  p.className = mine ? "me" : "them";
  p.innerHTML = "<strong>" + who + "</strong> " + text;
  const log = document.getElementById("convoLog");
  log.appendChild(p);
  requestAnimationFrame(() => {
    log.scrollTop = log.scrollHeight;
  });
}

function renderReplies() {
  const box = document.getElementById("convoReplies");
  box.innerHTML = "";
  playerReplies(convo.cat.id).forEach((r) => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = r.name;
    b.addEventListener("click", () => chooseReply(r.id));
    box.appendChild(b);
  });
}

function chooseReply(replyId) {
  if (!convo) return;
  const npc = actorById(convo.npcId);
  const def = personById(convo.npcId);
  const player = playerActor();
  const mine = followLine({ personality: "warm", name: state.sim.name }, replyId);
  const theirs = replyId === "end" ? npcLine(def, "chat", 3) : npcLine(def, convo.actionId, convo.turn + 1);
  say(player, mine, 3);
  addLog(state.sim.name, mine, true);
  setTimeout(() => {
    say(npc, theirs, 3.6);
    addLog(npc.name, theirs, false);
  }, 500);
  convo.turn += 1;
  reactTurn(replyId);
  if (replyId === "end" || convo.turn >= 3) {
    applyConvoGain();
    setTimeout(endConversation, 1400);
    document.getElementById("convoReplies").innerHTML = "";
  }
}

function applyConvoGain() {
  if (!convo || convo.applied) return;
  convo.applied = true;
  const rel = relOf(convo.npcId);
  let f = convo.act.friend;
  let r = convo.act.romance;
  if (hasTrait("social") && f > 0) f = Math.round(f * 1.2);
  rel.friend = clamp(rel.friend + f, 0, 100);
  rel.romance = clamp(rel.romance + r, 0, 100);
  applyNeeds({ social: 16, fun: 8 });
  addXp("charisma", 8);
  if (f) floatText((f > 0 ? "+" : "") + f + " Vennskap", f > 0 ? "good" : "bad");
  if (r) floatText((r > 0 ? "+" : "") + r + " Romanse ♥", r > 0 ? "love" : "bad");
  if (convo.actionId === "propose" && rel.romance >= 55) {
    state.family.partnerId = convo.npcId;
    state.family.status = "engaged";
    toast(actorById(convo.npcId).name + " sa ja! Dere er forlovet 💍");
    burstAtPair("hearts", 12);
  }
  if (rel.romance >= 75 && state.family.status === "single") {
    state.family.partnerId = convo.npcId;
    state.family.status = "dating";
  }
  refreshRelBars();
  save();
}

function endConversation(keepSheets) {
  if (!convo) return;
  const npc = actorById(convo.npcId);
  const player = playerActor();
  if (npc) { npc.move = "Idle"; npc.expression = "Smile"; npc.lean = 0; npc.bounce = false; npc.kissT = 0; npc.bellyFeel = 0; npc.bellyReach = false; }
  if (player) { player.move = "Idle"; player.expression = "Smile"; player.lean = 0; player.bounce = false; player.kissT = 0; player.bellyFeel = 0; player.bellyReach = false; }
  convo = null;
  world.setKissShot(false);
  document.getElementById("convoPanel").classList.remove("kiss-shot");
  document.getElementById("convoPanel").hidden = true;
  if (!keepSheets && activeSheet === "convo") activeSheet = null;
  world.endConversationShot(true);
}

function refreshRelBars() {
  if (!convo) return;
  const rel = relOf(convo.npcId);
  document.getElementById("friendBar").style.width = rel.friend + "%";
  document.getElementById("romanceBar").style.width = rel.romance + "%";
  document.getElementById("friendTitle").textContent = friendTitle(rel.friend) + " · " + Math.round(rel.friend);
  document.getElementById("romanceTitle").textContent = romanceTitle(rel.romance, relStatus(convo.npcId)) + " · " + Math.round(rel.romance);
  const mile = document.getElementById("romanceMile");
  if (mile) mile.textContent = romanceMilestone(rel.romance, relStatus(convo.npcId));
}

function talkToAdvisor() {
  walkToBank(true);
}

async function walkToBank(openLesson) {
  if (!state) return;
  closeAllSheets();
  await spawnAdvisor();
  const player = playerActor();
  const arve = actorById("arve");
  if (arve) {
    arve.x = ADVISOR_SPOT.x;
    arve.z = ADVISOR_SPOT.z;
    arve.path = [];
  }
  player.pending = null;
  walkTo(player, BANK_SPOT.x, BANK_SPOT.z);
  bankVisit = openLesson ? "learn" : "konto";
  toast("Du går til SimBanken…");
}

function checkBankArrival() {
  if (!bankVisit || !state) return;
  const player = playerActor();
  if (!player || player.path.length) return;
  if (Math.hypot(player.x - BANK_SPOT.x, player.z - BANK_SPOT.z) > 0.55) return;
  const tab = bankVisit === "learn" ? "laer" : "konto";
  bankVisit = false;
  const arve = actorById("arve");
  if (arve) {
    faceEachOther(player, arve);
    player.move = "Talk";
    arve.move = "Wave";
    say(arve, "Hei! Jeg er Arve. Velkommen til SimBanken.", 3.4);
    say(player, "Hei Arve, jeg vil se på økonomien.", 2.8);
  }
  addXp("economy", 4);
  world.controls.target.set(10.05, 1.25, 12.15);
  world.camera.position.set(7.4, 2.45, 9.85);
  world.controls.update();
  openBank(tab);
  toast("Arve: Buffer først, så fond. Dyrt forbrukslån sist.");
}

function inviteNeighbor() {
  const present = new Set(state.actors.map((a) => a.id));
  const pick = PEOPLE.find((p) => p.id !== state.sim.model && p.model !== state.sim.model && !present.has(p.id));
  if (!pick) { toast("Alle er allerede her."); return; }
  const actor = makeActor(pick, 3.1, 12.4, false);
  state.actors.push(actor);
  world.spawnPerson({ id: pick.id, model: pick.model, x: actor.x, z: actor.z, tint: pick.tint }).then(() => {
    walkTo(actor, 6.2, 8.4);
    say(actor, "Hei! Takk for invitasjonen.", 3);
  });
  toast(pick.name + " kommer på besøk!");
}

function doWorkShift() {
  if (state.workDoneDay === state.day) { toast("Du har allerede jobbet skiftet i dag."); return; }
  if (state.needs.energy < 18) { toast("Du er for sliten til å dra på jobb."); return; }
  const gross = grossShift(CAREERS[state.career].pay, hasTrait("ambitious"));
  const tax = taxOf(gross);
  const net = gross - tax;
  state.money += net;
  state.workDoneDay = state.day;
  applyNeeds({ energy: -28, fun: -12, hunger: -18, social: -8, bladder: -20, hygiene: -10 });
  addXp("tech", 16);
  addXp("charisma", 8);
  addXp("economy", 4);
  state.minutes += 8 * 60;
  if (state.minutes >= 24 * 60) {
    state.minutes -= 24 * 60;
    state.day += 1;
    onNewDay();
  }
  toast("Nettolønn " + formatMoney(net) + " etter skatt.");
  save();
  refreshHud();
}

function hideMenu() {
  document.getElementById("actionMenu").hidden = true;
  if (activeSheet === "social" || activeSheet === "object") activeSheet = null;
}

function payFromAccounts(cost, allowLoan) {
  if (state.money >= cost) {
    state.money -= cost;
    return true;
  }
  if (state.money + state.bank.buffer >= cost) {
    const rest = cost - state.money;
    state.money = 0;
    state.bank.buffer -= rest;
    toast("Brukte bufferkontoen til bryllupet.");
    return true;
  }
  if (allowLoan) {
    const need = cost - state.money - state.bank.buffer;
    state.bank.buffer = 0;
    state.money = 0;
    state.bank.consumerLoan += need;
    toast("Resten ble lagt på lån. Husk den høye renta!");
    return true;
  }
  return false;
}

function showBanner(text) {
  const el = document.getElementById("celebrateBanner");
  if (!el) return;
  el.textContent = text;
  el.hidden = false;
  setTimeout(() => { el.hidden = true; }, 4200);
}

function partnerActor() {
  return state.family && state.family.partnerId ? actorById(state.family.partnerId) : null;
}

async function ensurePartnerHome() {
  if (!state.family || !state.family.partnerId) return;
  if (actorById(state.family.partnerId)) return;
  const def = personById(state.family.partnerId);
  if (!def) return;
  const actor = makeActor(def, 6.4, 8.6, false);
  actor.household = true;
  state.actors.push(actor);
  await world.spawnPerson({ id: def.id, model: def.model, x: actor.x, z: actor.z, tint: def.tint });
}

function restoreFamilyWorld() {
  world.hideWeddingArch();
  world.hideCrib();
  world.hideToddler();
  if (state.family && state.family.baby) {
    if (state.family.baby.stage === "toddler") {
      world.showToddler(6.5, 5.7, "#d4784a");
    } else {
      world.showCrib(4.15, 5.85);
      world.setBabyMood(state.family.baby.mood || 70);
    }
  }
}

function openWeddingSheet(npcId) {
  if (npcId) state.family.partnerId = state.family.partnerId || npcId;
  openSheet("wedding");
  const body = document.getElementById("weddingBody");
  body.innerHTML =
    "<p class='sheet-lead'>Velg bryllup. Koselig hagebryllup koster 1 800 kr. Stort drømmebryllup koster 12 000 kr og kan bruke bufferkonto eller lån.</p>" +
    "<button type='button' class='hud-btn' data-wedding='garden'>Koselig hagebryllup · 1 800 kr</button>" +
    "<button type='button' class='hud-btn ghost' data-wedding='dream'>Stort drømmebryllup · 12 000 kr</button>";
}

function openBabySheet(npcId) {
  if (state.family && state.family.pregnancy && pregnancyWeek(state.family.pregnancy) >= 40) {
    openBirthModal();
    return;
  }
  startPregnancy(npcId);
}

function fillBabyNamePicks() {
  const picks = document.getElementById("babyNamePicks");
  picks.innerHTML = "";
  BABY_NAMES.forEach((n) => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = n;
    b.addEventListener("click", () => { document.getElementById("babyNameInput").value = n; });
    picks.appendChild(b);
  });
}

function pregnancyWeek(preg) {
  if (!preg) return 0;
  return Math.max(1, Math.min(40, Math.round(1 + (preg.progress || 0) * 39)));
}

function pregnancyTrimester(preg) {
  const week = pregnancyWeek(preg);
  if (week <= 12) return 1;
  if (week <= 27) return 2;
  return 3;
}

function startPregnancy(npcId) {
  if (!state.family) state.family = defaultFamily();
  if (state.family.baby) { toast("Dere har allerede barn."); return; }
  if (state.family.pregnancy) { toast("Du er allerede gravid."); openFamily(); return; }
  const partnerId = npcId || state.family.partnerId;
  if (!partnerId || !canHaveBaby(partnerId)) {
    toast("Bli gift, eller kjærester med Romanse 75, for å få barn.");
    return;
  }
  state.family.partnerId = partnerId;
  state.family.pregnancy = {
    partnerId,
    progress: 0.02,
    startedDay: state.day,
    trimester: 1,
    toldKick: false,
    toldBirthSoon: false
  };
  closeAllSheets();
  showBanner("Gratulerer! Du er gravid!");
  toast("1. trimester · magen begynner så vidt å synes.");
  applyNeeds({ fun: 10, social: 8 });
  save();
  refreshHud();
  renderPregCard();
}

function skipPregnancy() {
  const preg = state.family && state.family.pregnancy;
  if (!preg) return;
  const tri = pregnancyTrimester(preg);
  if (tri === 1) preg.progress = 12 / 39;
  else if (tri === 2) preg.progress = 27 / 39;
  else preg.progress = 1;
  tickPregnancy(0, true);
  save();
  refreshHud();
}

function openBirthModal() {
  birthReady = true;
  fillBabyNamePicks();
  const title = document.querySelector("#babySheet h2");
  if (title) title.textContent = "Fødselen er i gang! 🎉";
  const lead = document.querySelector("#babySheet .sheet-lead");
  if (lead) lead.textContent = "Babyen er klar. Velg et navn, eller skriv ditt eget.";
  const btn = document.getElementById("btnConfirmBaby");
  if (btn) btn.textContent = "Velkommen, lille venn";
  openSheet("baby");
}

function tickPregnancy(gameMins, force) {
  const preg = state.family && state.family.pregnancy;
  const player = playerActor();
  if (!preg) {
    if (player) { player.pregnancy = 0; player.pregPose = 0; }
    renderPregCard();
    return;
  }
  if (!state.paused || force) preg.progress = Math.min(1, (preg.progress || 0) + (gameMins || 0) / PREG_MINUTES);
  const week = pregnancyWeek(preg);
  const tri = pregnancyTrimester(preg);
  if (player) {
    player.pregnancy = preg.progress;
    player.pregPose = tri === 1 ? 0.25 : tri === 2 ? 0.6 : 1;
  }
  if (tri !== preg.trimester) {
    preg.trimester = tri;
    if (tri === 2) {
      showBanner("2. trimester · babymagen synes godt!");
      toast("Klærne sitter annerledes. Du kjenner små spark snart.");
    } else if (tri === 3) {
      showBanner("3. trimester · snart tid for fødsel!");
      toast("Babyen sparker! 🤰");
      preg.toldKick = true;
    }
    save();
  }
  if (tri === 3 && week >= 34 && !preg.toldBirthSoon) {
    preg.toldBirthSoon = true;
    toast("Snart tid for fødsel!");
  } else if (tri === 3 && week >= 30 && !preg.toldKick) {
    preg.toldKick = true;
    toast("Babyen sparker!");
  }
  renderPregCard();
  if (preg.progress >= 1 && !birthReady && document.getElementById("babySheet").hidden) {
    openBirthModal();
  }
}

function renderPregCard() {
  const card = document.getElementById("pregCard");
  if (!card) return;
  const preg = state && state.family && state.family.pregnancy;
  if (!preg) {
    card.hidden = true;
    return;
  }
  const week = pregnancyWeek(preg);
  const tri = pregnancyTrimester(preg);
  card.hidden = false;
  document.getElementById("pregTitle").textContent = "Gravid · " + tri + ". trimester (Uke " + week + ")";
  document.getElementById("pregBar").style.width = Math.round((preg.progress || 0) * 100) + "%";
  const skip = document.getElementById("btnPregSkip");
  skip.textContent = tri >= 3 ? "Fødsel nå" : "Neste trimester";
}

function renderFamilySheet() {
  const body = document.getElementById("familyBody");
  const fam = state.family || defaultFamily();
  const partner = fam.partnerId ? (personById(fam.partnerId) || {}).name : "Ingen ennå";
  let html = "<p class='sheet-lead'>Status: " + (fam.status === "married" ? "Gift 💍" : fam.status === "engaged" ? "Forlovet 💍" : fam.status === "dating" ? "Kjærester" : "Singel") +
    " · Partner: " + displayName(partner || "Ingen ennå") + "</p>";
  if (fam.status === "engaged") html += "<button type='button' class='hud-btn' id='btnFamilyWedding'>Arranger bryllup! 💒</button>";
  if (fam.pregnancy) {
    const week = pregnancyWeek(fam.pregnancy);
    const tri = pregnancyTrimester(fam.pregnancy);
    html += "<p><strong>Gravid · " + tri + ". trimester (Uke " + week + ")</strong></p>";
    html += "<button type='button' class='hud-btn' id='btnFamilyPregSkip'>" + (tri >= 3 ? "Fødsel nå" : "Neste trimester") + "</button>";
  } else if (fam.baby) {
    html += "<p><strong>" + fam.baby.name + "</strong> · " + (fam.baby.stage === "toddler" ? "Småbarn" : "Baby") + " · humør " + Math.round(fam.baby.mood) + "</p>";
    if (fam.baby.stage !== "toddler") {
      html += "<div class='quick-grid'>" +
        "<button type='button' class='quick-btn' data-baby='feed'>Mate baby</button>" +
        "<button type='button' class='quick-btn' data-baby='cuddle'>Kose & bære</button>" +
        "<button type='button' class='quick-btn' data-baby='diaper'>Skifte bleie</button>" +
        "<button type='button' class='quick-btn' data-baby='sing'>Synge vuggesang</button>" +
        "<button type='button' class='quick-btn' data-baby='birthday'>Feir bursdag 🎂</button>" +
        "</div>";
    }
  } else if (fam.partnerId && canHaveBaby(fam.partnerId)) {
    html += "<button type='button' class='hud-btn' id='btnFamilyBaby'>Få barn 👶</button>";
  } else {
    html += "<p class='sheet-lead'>Bli gift, eller kjærester med Romanse 75, for å få barn.</p>";
  }
  body.innerHTML = html;
}

async function runWedding(style) {
  const cost = style === "dream" ? 12000 : 1800;
  if (!payFromAccounts(cost, style === "dream")) {
    toast("Du har ikke råd til dette bryllupet ennå.");
    return;
  }
  if (convo) {
    applyConvoGain();
    endConversation();
  }
  closeAllSheets();
  const partnerId = state.family.partnerId;
  await ensurePartnerHome();
  const player = playerActor();
  const partner = actorById(partnerId);
  if (!partner) { toast("Partneren er ikke her."); return; }
  state.family.status = "married";
  state.family.weddingStyle = style;
  partner.household = true;
  world.showWeddingArch(6.3, 11.35);
  player.path = [];
  partner.path = [];
  player.x = 5.85; player.z = 11.15;
  partner.x = 6.75; partner.z = 11.15;
  faceEachOther(player, partner);
  state.actors.filter((a) => !a.player && a.id !== partnerId).forEach((n, i) => {
    n.path = [];
    walkTo(n, 4.6 + i * 1.1, 12.3);
    n.move = "Cheer";
    n.expression = "Excited";
  });
  world.burstFx(6.3, 2.2, 11.35, "confetti", style === "dream" ? 28 : 16);
  world.burstFx(6.3, 1.9, 11.35, "hearts", 14);
  world.beginConversationShot("player", partnerId);
  world.setKissShot(true);
  weddingKiss = { partnerId, t: 0, started: performance.now(), hearts: false };
  startKissMoment(player, partner);
  showBanner(state.sim.name + " og " + partner.name + " er gift! 💍");
  toast("Gratulerer! " + partner.name + " flytter inn.");
  applyNeeds({ social: 24, fun: 22 });
  save();
  refreshHud();
}

function confirmBabyName() {
  if (!(state.family && state.family.pregnancy) && !birthReady) {
    toast("Fødselen har ikke startet ennå.");
    return;
  }
  const name = (document.getElementById("babyNameInput").value || "").trim() || "Sofie";
  state.family.baby = {
    name: name.slice(0, 16),
    bornDay: state.day,
    care: 0,
    mood: 74,
    stage: "baby"
  };
  state.family.pregnancy = null;
  birthReady = false;
  const player = playerActor();
  if (player) { player.pregnancy = 0; player.pregPose = 0; }
  world.clearBump("player");
  world.showCrib(4.15, 5.85);
  closeAllSheets();
  showBanner("Velkommen, " + state.family.baby.name + "! 👶");
  toast("Barnetrygd kommer inn i SimBanken. Bleier og mat koster litt hver dag.");
  applyNeeds({ social: 12, fun: 16 });
  save();
  openFamily();
}

function careBaby(kind) {
  const baby = state.family && state.family.baby;
  if (!baby || baby.stage === "toddler") return;
  const costs = { feed: 28, diaper: 22, cuddle: 0, sing: 0, birthday: 0 };
  const cost = costs[kind] || 0;
  if (cost && state.money < cost) { toast("Ikke nok på brukskontoen."); return; }
  if (cost) state.money -= cost;
  baby.care += 1;
  baby.mood = clamp(baby.mood + (kind === "cuddle" || kind === "sing" ? 10 : 8), 0, 100);
  world.setBabyMood(baby.mood);
  world.burstFx(4.15, 1.2, 5.85, "hearts", 7);
  const player = playerActor();
  walkTo(player, 4.15, 6.55);
  player.move = kind === "sing" ? "Cheer" : "Talk";
  applyNeeds({ social: 6, fun: 8, energy: -4 });
  const lines = {
    feed: baby.name + " spiser og smiler.",
    cuddle: "Du koser og bærer " + baby.name + ".",
    diaper: "Bleien er skiftet. " + baby.name + " er fornøyd.",
    sing: "Du synger vuggesang for " + baby.name + ".",
    birthday: ""
  };
  if (kind === "birthday") {
    celebrateBirthday();
    return;
  }
  toast(lines[kind] || "Babyen har det bra.");
  save();
  refreshHud();
  renderFamilySheet();
}

function celebrateBirthday() {
  const baby = state.family && state.family.baby;
  if (!baby) return;
  if (baby.care < 3 && state.day - baby.bornDay < 1) {
    toast("Stell babyen litt først, eller vent til neste dag.");
    return;
  }
  baby.stage = "toddler";
  world.hideCrib();
  world.showToddler(6.5, 5.7, "#d4784a");
  world.burstFx(6.5, 1.3, 5.7, "confetti", 16);
  showBanner(baby.name + " har bursdag og blir smårolling! 🎂");
  toast(baby.name + " går nå rundt i huset.");
  save();
  renderFamilySheet();
}

function openFamily() {
  openSheet("family");
  renderFamilySheet();
}

function onNewDay() {
  const info = advanceBankDay(state);
  if (info.unpaid) toast("Regningene ble lagt på forbrukslånet. Dyrt!");
  else if (info.interest) toast("Ny dag: +" + formatMoney(info.interest) + " i rente.");
}

function findObjectByTypes(types) {
  return state.objects.find((o) => types.indexOf(o.type) !== -1);
}

function queueQuick(types, actionId) {
  const o = findObjectByTypes(types);
  if (!o) { toast("Fant ikke møbelet."); return; }
  closeAllSheets();
  enqueueObjectAction(o.id, actionId);
}

function renderQuickActions() {
  const grid = document.getElementById("quickGrid");
  const items = [
    { label: "Spise mat", run: () => queueQuick(["fridge", "stove", "counter"], "cook") },
    { label: "Sove", run: () => queueQuick(["betterbed", "bed"], "sleep") },
    { label: "Dusje", run: () => queueQuick(["shower"], "shower") },
    { label: "Gå på do", run: () => queueQuick(["toilet"], "toilet") },
    { label: "Se på TV / slappe av", run: () => queueQuick(["designsofa", "sofa", "tv"], "tv") },
    { label: "Gå på jobb", run: () => { closeAllSheets(); doWorkShift(); } },
    { label: "Inviter nabo", run: () => { closeAllSheets(); inviteNeighbor(); } },
    { label: "Familie / baby", run: () => { closeAllSheets(); openFamily(); } },
    { label: "Gå til banken", run: () => walkToBank(false) }
  ];
  grid.innerHTML = "";
  items.forEach((it) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "quick-btn";
    b.textContent = it.label;
    b.addEventListener("click", it.run);
    grid.appendChild(b);
  });
}

function nearbyNpcs() {
  const player = playerActor();
  return state.actors.filter((a) => !a.player).map((a) => ({
    actor: a,
    dist: Math.hypot(a.x - player.x, a.z - player.z)
  })).sort((a, b) => a.dist - b.dist);
}

function renderTalkList() {
  const list = document.getElementById("talkList");
  list.innerHTML = "";
  nearbyNpcs().forEach(({ actor, dist }) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "talk-item";
    b.innerHTML = "<strong>" + actor.name + "</strong><span>" + (actor.id === "arve" ? "Rådgiver i SimBanken" : (dist < 4 ? "I nærheten" : "Lenger unna")) + "</span>";
    b.addEventListener("click", () => {
      closeAllSheets();
      if (actor.id === "arve") walkToBank(false);
      else startConversation(actor.id, "chat");
    });
    list.appendChild(b);
  });
  if (!list.children.length) {
    list.innerHTML = "<p class='sheet-lead'>Ingen andre er hjemme. Inviter en nabo først.</p>";
  }
}

function openBank(tab) {
  if (!state) return;
  if (tab) state.bank.tab = tab;
  openSheet("bank");
  paintBank();
}

function paintBank() {
  if (!state) return;
  document.querySelectorAll(".bank-tab").forEach((b) => {
    b.classList.toggle("is-on", b.getAttribute("data-bank-tab") === (state.bank.tab || "konto"));
  });
  const body = document.getElementById("bankBody");
  body.innerHTML = renderBank(state, CAREERS[state.career].title, CAREERS[state.career].pay);
}

function handleBankClick(e) {
  const tab = e.target.closest("[data-bank-tab]");
  if (tab) {
    state.bank.tab = tab.getAttribute("data-bank-tab");
    paintBank();
    return;
  }
  const xfer = e.target.closest("[data-xfer]");
  if (xfer) {
    const kind = xfer.getAttribute("data-xfer");
    const raw = xfer.getAttribute("data-amt");
    let err = null;
    if (kind === "toBuffer") err = transfer(state, "bruk", "buffer", raw === "all" ? state.money : +raw);
    else if (kind === "toBruk") err = transfer(state, "buffer", "bruk", raw === "all" ? state.bank.buffer : +raw);
    else if (kind === "buyIndex") err = buyIndex(state, raw === "all" ? state.money : +raw);
    else if (kind === "sellIndex") err = sellIndex(state, raw === "all" ? state.bank.indexUnits * state.bank.indexPrice : +raw);
    else if (kind === "payHome") err = payLoan(state, "home", raw === "all" ? state.bank.homeLoan : +raw);
    else if (kind === "payConsumer") err = payLoan(state, "consumer", raw === "all" ? state.bank.consumerLoan : +raw);
    if (err) toast(err);
    else {
      if (kind === "toBuffer" || kind === "buyIndex" || kind === "payConsumer") addXp("economy", 6);
      toast("SimBanken er oppdatert.");
      save();
    }
    paintBank();
    refreshHud();
    return;
  }
  if (e.target.closest("[data-advisor]")) {
    talkToAdvisor();
    return;
  }
  const loan = e.target.closest("[data-loan]");
  if (loan) {
    const err = takeLoan(state, loan.getAttribute("data-loan") === "take-home" ? "home" : "consumer");
    if (err) toast(err);
    else toast("Lånet er utbetalt til brukskontoen.");
    paintBank();
    refreshHud();
    save();
    return;
  }
  const dil = e.target.closest("[data-dilemma]");
  if (dil) {
    const d = DILEMMAS.find((x) => x.id === dil.getAttribute("data-dilemma"));
    const result = applyDilemma(state, d, dil.getAttribute("data-choice"));
    if (result.ok) {
      addXp("economy", 10);
      toast("Smart valg!");
    } else toast("Det ble en dyrere løsning.");
    paintBank();
    refreshHud();
    save();
  }
}

function updatePlacePill() {
  const pill = document.getElementById("placePill");
  if (placing) {
    pill.hidden = false;
    document.getElementById("placePillText").textContent = "Plasser " + CATALOG[placing].name + " — trykk i huset";
  } else pill.hidden = true;
}

function cycleSpeed() {
  if (!state) return;
  if (state.paused) {
    state.paused = false;
    state.speed = 1;
  } else if (state.speed === 1) state.speed = 2;
  else if (state.speed === 2) state.speed = 3;
  else {
    state.paused = true;
    state.speed = 1;
  }
  refreshHud();
}

function showObjectMenu(objId, sx, sy) {
  const o = state.objects.find((x) => x.id === objId);
  if (!o) return;
  selectedObj = o;
  const menu = document.getElementById("actionMenu");
  menu.innerHTML = "<h3>" + CATALOG[o.type].name + "</h3>";
  (ACTIONS[o.type] || []).forEach((act) => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = act.icon + "  " + act.name;
    b.addEventListener("click", (ev) => {
      ev.stopPropagation();
      enqueueObjectAction(o.id, act.id);
    });
    menu.appendChild(b);
  });
  openSheet("object");
  if (!isMobile()) {
    const rect = document.getElementById("stageWrap").getBoundingClientRect();
    menu.style.left = Math.min(rect.width - 220, Math.max(8, sx)) + "px";
    menu.style.top = Math.min(rect.height - 180, Math.max(8, sy)) + "px";
  }
}

function canPlace(type, x, z, ignoreId) {
  const d = CATALOG[type];
  if (x < 0.6 || z < 0.6 || x > 11.4 || z > 13.4) return false;
  return !occupyList().some((o) => o.id !== ignoreId && Math.abs(x - o.x) < (d.w + o.w) / 2 && Math.abs(z - o.z) < (d.d + o.d) / 2);
}

function handleTap(sx, sy) {
  if (!state) return;
  const hit = world.pick(sx, sy, isMobile() ? 36 : 18);
  if (!hit) return;
  if (state.mode === "buy" || placing) {
    handleBuyTap(hit);
    return;
  }
  if (hit.kind === "crib" || hit.kind === "toddler") {
    openFamily();
    return;
  }
  if (hit.kind === "bank" || (hit.kind === "person" && hit.id === "arve")) {
    walkToBank(false);
    return;
  }
  if (hit.kind === "person" && hit.id !== "player") {
    openSocialMenu(hit.id, sx, sy);
    return;
  }
  if (hit.kind === "furniture") {
    showObjectMenu(hit.id, sx, sy);
    return;
  }
  if (hit.kind === "ground") {
    if (convo || weddingKiss) return;
    const actor = playerActor();
    actor.pending = null;
    walkTo(actor, hit.x, hit.z);
    hideMenu();
    closeAllSheets();
    showWalkRipple(sx, sy);
  }
}

function handleBuyTap(hit) {
  if (placing && hit.kind === "ground") {
    const x = snap(hit.x), z = snap(hit.z);
    if (!canPlace(placing, x, z)) { toast("Kan ikke plassere der."); return; }
    const price = CATALOG[placing].price;
    if (state.money < price) { toast("Du har ikke råd."); return; }
    state.money -= price;
    state.objects.push(obj(placing, x, z));
    world.setFurniture(state.objects);
    toast("Kjøpte " + CATALOG[placing].name.toLowerCase() + ".");
    placing = null;
    world.setGhost(null);
    updatePlacePill();
    save();
    refreshHud();
    return;
  }
  if (hit.kind === "furniture") {
    selectedObj = state.objects.find((o) => o.id === hit.id);
    document.getElementById("btnSell").disabled = !selectedObj;
    toast("Valgt: " + CATALOG[selectedObj.type].name);
  }
}

function sellObject(o) {
  if (!o) return;
  const price = Math.round((CATALOG[o.type].price || 40) * 0.5);
  state.money += price;
  state.objects = state.objects.filter((x) => x.id !== o.id);
  selectedObj = null;
  world.setFurniture(state.objects);
  toast("Solgt for " + formatMoney(price));
  save();
}

function renderQueue() {
  const el = document.getElementById("queue");
  el.innerHTML = "";
  state.queue.forEach((q, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.title = "Avbryt: " + q.name;
    b.innerHTML = q.icon + '<span class="q-label">' + q.name + "</span>";
    if (i === 0) b.classList.add("is-now");
    b.addEventListener("click", (ev) => {
      ev.stopPropagation();
      if (i === 0 && playerActor().action) {
        if (playerActor().action.sleep) wakeFromBed(playerActor());
        playerActor().action = null;
        playerActor().path = [];
      }
      state.queue.splice(i, 1);
      renderQueue();
    });
    el.appendChild(b);
  });
}

function renderCatalog() {
  const list = document.getElementById("catalogList");
  list.innerHTML = "";
  BUY_LIST.forEach((type) => {
    const d = CATALOG[type];
    const b = document.createElement("button");
    b.type = "button";
    b.className = "catalog-item" + (placing === type ? " is-on" : "");
    b.innerHTML = "<span>" + d.icon + " " + d.name + "</span><strong>" + formatMoney(d.price) + "</strong>";
    b.addEventListener("click", () => {
      placing = type;
      closeAllSheets();
      if (state) state.mode = "buy";
      updatePlacePill();
      renderCatalog();
    });
    list.appendChild(b);
  });
}

function lowestNeed() {
  let key = NEED_KEYS[0];
  NEED_KEYS.forEach((k) => { if (state.needs[k] < state.needs[key]) key = k; });
  return key;
}

function setText(id, value) {
  const el = document.getElementById(id);
  if (el) el.textContent = value;
}

function refreshHud() {
  if (!state) return;
  const day = "Dag " + state.day;
  const time = formatTime(state.minutes);
  const money = formatMoney(state.money);
  setText("dayLabel", day);
  setText("dayLabelM", day);
  setText("timeLabel", time);
  setText("timeLabelM", time);
  setText("periodLabel", periodName(state.minutes));
  setText("moneyLabel", money);
  setText("moneyLabelM", money);
  setText("simNameHud", state.sim.name);
  setText("simNameHudD", state.sim.name);
  setText("simNameTop", state.sim.name);
  const m = moodValue();
  setText("moodLabel", moodName(m));
  setText("moodLabelD", moodName(m));
  setText("careerLabel", CAREERS[state.career].title);
  setText("careerLabelD", CAREERS[state.career].title);
  setText("skCook", state.skills.cooking);
  setText("skTech", state.skills.tech);
  setText("skChar", state.skills.charisma);
  setText("skEcon", state.skills.economy || 1);
  setText("skCookD", state.skills.cooking);
  setText("skTechD", state.skills.tech);
  setText("skCharD", state.skills.charisma);
  setText("skEconD", state.skills.economy || 1);
  NEED_KEYS.forEach((k) => {
    document.querySelectorAll('.need[data-need="' + k + '"]').forEach((row) => {
      const v = state.needs[k];
      row.querySelector("b").style.width = v + "%";
      row.classList.toggle("mid", v < 55 && v >= 28);
      row.classList.toggle("low", v < 28);
    });
  });
  const pb = document.getElementById("plumbob");
  pb.classList.toggle("mid", m < 60 && m >= 35);
  pb.classList.toggle("low", m < 35);
  const low = lowestNeed();
  const lowV = state.needs[low];
  const pill = document.getElementById("needPill");
  pill.textContent = lowV < 55 ? NEED_LABELS[low] : moodName(m);
  pill.classList.toggle("mid", lowV < 55 && lowV >= 28);
  pill.classList.toggle("low", lowV < 28);
  const dot = document.getElementById("moodDot");
  dot.classList.toggle("mid", m < 60 && m >= 35);
  dot.classList.toggle("low", m < 35);
  document.getElementById("btnMute").textContent = state.muted ? "Stille" : "Lyd";
  document.getElementById("btnMuteM").textContent = state.muted ? "Stille" : "Lyd";
  document.getElementById("btnPause").setAttribute("aria-pressed", state.paused ? "true" : "false");
  document.querySelectorAll(".spd[data-speed]").forEach((b) => {
    b.classList.toggle("is-on", !state.paused && +b.getAttribute("data-speed") === state.speed);
  });
  document.getElementById("btnSpeedCycle").textContent = state.paused ? "❚❚" : state.speed + "x";
  document.getElementById("btnLive").classList.toggle("is-on", state.mode === "live");
  document.getElementById("btnBuy").classList.toggle("is-on", state.mode === "buy");
  document.getElementById("hint").textContent = placing
    ? "Trykk i huset for å plassere"
    : "Trykk på gulvet for å gå, eller på en person for å snakke";
  updatePlacePill();
  world.setMood(m);
  world.setTimeOfDay(state.minutes);
  world.renderPortrait(portrait, "player");
  world.renderPortrait(portraitM, "player");
  world.renderPortrait(portraitSheet, "player");
  if (convo) world.renderPortrait(talkPortrait, convo.npcId);
  updateBubbles();
  renderPeopleStrip();
}

function updateBubbles() {
  const layer = document.getElementById("bubbles");
  layer.innerHTML = "";
  if (!state) return;
  state.actors.forEach((a) => {
    if (!a.speech) return;
    const pos = world.projectBubble(a.id);
    if (!pos || !pos.visible) return;
    const el = document.createElement("div");
    el.className = "bubble";
    const text = a.speech.text.length > 72 ? a.speech.text.slice(0, 70) + "…" : a.speech.text;
    el.textContent = text;
    layer.appendChild(el);
    const bw = el.offsetWidth || 120;
    const bh = el.offsetHeight || 36;
    const x = Math.min(layer.clientWidth - bw / 2 - 8, Math.max(bw / 2 + 8, pos.x));
    const y = Math.min(layer.clientHeight - 8, Math.max(bh + 10, pos.y));
    el.style.left = x + "px";
    el.style.top = y + "px";
  });
}

function renderPeopleStrip() {
  const el = document.getElementById("peopleStrip");
  if (!state) return;
  el.innerHTML = "";
  state.actors.filter((a) => !a.player).forEach((a) => {
    const rel = a.id === "arve" ? null : relOf(a.id);
    const b = document.createElement("button");
    b.type = "button";
    b.className = "person-chip";
    b.innerHTML = "<strong>" + displayName(a.name) + "</strong><span>" + (a.id === "arve" ? "Rådgiver" : friendTitle(rel.friend)) + "</span>";
    b.addEventListener("click", () => {
      if (a.id === "arve") {
        walkToBank(false);
        return;
      }
      world.focusPerson(a.id);
      openSocialMenu(a.id, 80, 80);
    });
    el.appendChild(b);
  });
}

function setMode(mode) {
  state.mode = mode;
  placing = null;
  selectedObj = null;
  world.setGhost(null);
  hideMenu();
  updatePlacePill();
  if (mode === "buy") {
    renderCatalog();
    openSheet("buy");
  } else if (activeSheet === "buy") closeAllSheets();
  refreshHud();
}

function checkConsequences() {
  const actor = playerActor();
  if (state.needs.energy <= 0 && !state.passedOut) {
    state.passedOut = true;
    actor.path = [];
    actor.action = { name: "Besvimt", mins: 180, left: 180, needs: { energy: 50 }, sleep: true };
    const bed = findObjectByTypes(["betterbed", "bed"]);
    if (bed) lieInBed(actor, bed);
    say(actor, "Jeg… må… sove…", 3);
    toast(state.sim.name + " besvimte av utmattelse.");
  }
  if (state.needs.energy > 20) state.passedOut = false;
  if (state.needs.bladder <= 0 && !state.accident) {
    state.accident = true;
    state.needs.hygiene = clamp(state.needs.hygiene - 40, 0, 100);
    toast("Uhell! Hygiene stupte.");
  }
  if (state.needs.bladder > 25) state.accident = false;
}

function advanceTime(gameMins) {
  state.minutes += gameMins;
  while (state.minutes >= 24 * 60) {
    state.minutes -= 24 * 60;
    state.day += 1;
    onNewDay();
    toast("Dag " + state.day + " begynner.");
  }
}

async function startGame(sim, fromSave) {
  document.getElementById("loadScreen").hidden = false;
  document.getElementById("loadText").textContent = "Laster hus og mennesker…";
  world.people.forEach((_, id) => world.removePerson(id));
  if (fromSave) {
    objSeq = fromSave.objSeq || 40;
    state = newState(fromSave.sim || defaultSim());
    Object.assign(state, {
      needs: fromSave.needs || state.needs,
      money: fromSave.money,
      day: fromSave.day,
      minutes: fromSave.minutes,
      speed: fromSave.speed || 1,
      skills: Object.assign({ cooking: 1, tech: 1, charisma: 1, economy: 1 }, fromSave.skills || {}),
      xp: Object.assign({ cooking: 0, tech: 0, charisma: 0, economy: 0 }, fromSave.xp || {}),
      career: fromSave.career || 0,
      rel: fromSave.rel || state.rel,
      objects: fromSave.objects || defaultObjects(),
      muted: !!fromSave.muted,
      workDoneDay: fromSave.workDoneDay || 0,
      bank: Object.assign(defaultBank(), fromSave.bank || {}),
      family: Object.assign(defaultFamily(), fromSave.family || {})
    });
    if (state.family && state.family.pregnancy && state.family.baby) state.family.pregnancy = null;
    if (state.sim && state.sim.name === "Henrik") state.sim.name = "Einar";
    ensureRelPeople();
  } else {
    state = newState(sim);
    upsertProfile(sim && sim.name);
  }
  try {
    await spawnCast();
    await ensurePartnerHome();
    restoreFamilyWorld();
    tickPregnancy(0, true);
  } catch (err) {
    document.getElementById("loadText").textContent = "Kunne ikke laste 3D-menneskene. Last siden på nytt.";
    console.error(err);
    return;
  }
  document.getElementById("startModal").hidden = true;
  document.getElementById("loadScreen").hidden = true;
  running = true;
  world.resize();
  world.fitHouse();
  renderQueue();
  refreshHud();
  save();
  toast("Velkommen hjem, " + state.sim.name + "!");
}

function openStart(showContinue) {
  running = false;
  document.getElementById("startModal").hidden = false;
  document.getElementById("continueRow").hidden = !showContinue;
}

function buildCreator() {
  const models = document.getElementById("modelPicks");
  PEOPLE.forEach((p) => {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.model = p.model;
    b.textContent = p.name;
    b.addEventListener("click", () => {
      createSim.model = p.model;
      createSim.tint = p.tint;
      if (!document.getElementById("nameInput").value || PEOPLE.some((x) => x.name === document.getElementById("nameInput").value)) {
        document.getElementById("nameInput").value = p.name;
        createSim.name = p.name;
      }
      refreshCreator();
    });
    models.appendChild(b);
  });
  const tints = document.getElementById("outfitColors");
  TINTS.forEach((c) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "swatch";
    b.style.background = c;
    b.addEventListener("click", () => { createSim.tint = c; refreshCreator(); });
    tints.appendChild(b);
  });
  const traits = document.getElementById("traitPicks");
  TRAITS.forEach((t) => {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.trait = t.id;
    b.textContent = t.name;
    b.addEventListener("click", () => {
      const i = createSim.traits.indexOf(t.id);
      if (i !== -1) createSim.traits.splice(i, 1);
      else if (createSim.traits.length < 2) createSim.traits.push(t.id);
      refreshCreator();
    });
    traits.appendChild(b);
  });
  document.getElementById("namePresets").addEventListener("click", (e) => {
    const btn = e.target.closest("button");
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
  document.querySelectorAll("#modelPicks button").forEach((b) => b.classList.toggle("is-on", b.dataset.model === createSim.model));
  Array.prototype.forEach.call(document.getElementById("outfitColors").children, (b, i) => {
    b.classList.toggle("is-on", TINTS[i] === createSim.tint);
  });
  document.querySelectorAll("#traitPicks button").forEach((b) => b.classList.toggle("is-on", createSim.traits.indexOf(b.dataset.trait) !== -1));
  document.getElementById("traitCount").textContent = createSim.traits.length + "/2";
  const blurbs = createSim.traits.map((id) => TRAITS.find((t) => t.id === id).blurb);
  document.getElementById("traitBlurb").textContent = blurbs.join(" ") || "Velg to trekk som former hverdagen.";
}

function bindUi() {
  document.getElementById("btnStart").addEventListener("click", () => {
    createSim.name = document.getElementById("nameInput").value.trim() || "Nora";
    if (createSim.traits.length < 2) createSim.traits = ["social", "foodie"];
    upsertProfile(createSim.name);
    startGame({ ...createSim, traits: createSim.traits.slice() });
  });
  document.getElementById("btnQuick").addEventListener("click", () => {
    upsertProfile(defaultSim().name);
    startGame(defaultSim());
  });
  document.getElementById("btnProfileStart").addEventListener("click", openProfileSheet);
  document.getElementById("btnProfileM").addEventListener("click", openProfileSheet);
  document.getElementById("btnProfileLogin").addEventListener("click", () => {
    const name = document.getElementById("profileNameInput").value;
    const profile = upsertProfile(name);
    const dump = loadSave();
    closeAllSheets();
    document.getElementById("startModal").hidden = true;
    if (dump) startGame(dump.sim || defaultSim(), dump);
    else {
      createSim.name = profile.name;
      document.getElementById("nameInput").value = profile.name;
      openStart(false);
      toast("Ny profil: " + profile.name + ". Lag din sim.");
    }
  });
  document.getElementById("btnExportSave").addEventListener("click", async () => {
    if (state) save();
    const code = exportSaveCode();
    const box = document.getElementById("saveCodeBox");
    box.value = code || "";
    if (!code) { toast("Ingen lagring å eksportere ennå."); return; }
    try { await navigator.clipboard.writeText(code); toast("Lagringskoden er kopiert."); }
    catch (e) { toast("Kopier koden fra feltet."); }
  });
  document.getElementById("btnImportSave").addEventListener("click", () => {
    try {
      const profile = importSaveCode(document.getElementById("saveCodeBox").value);
      const dump = loadSave();
      closeAllSheets();
      if (dump) startGame(dump.sim || defaultSim(), dump);
      toast("Importerte profilen " + profile.name + ".");
    } catch (e) {
      toast("Kunne ikke lese lagringskoden.");
    }
  });
  document.getElementById("btnContinue").addEventListener("click", () => {
    const dump = loadSave();
    if (dump) startGame(null, dump);
  });
  document.getElementById("btnPause").addEventListener("click", () => { if (state) { state.paused = !state.paused; refreshHud(); } });
  document.querySelectorAll(".spd[data-speed]").forEach((b) => {
    b.addEventListener("click", () => {
      if (!state) return;
      state.speed = +b.getAttribute("data-speed");
      state.paused = false;
      refreshHud();
    });
  });
  document.getElementById("btnSpeedCycle").addEventListener("click", cycleSpeed);
  document.getElementById("btnLive").addEventListener("click", () => { if (state) setMode("live"); });
  document.getElementById("btnBuy").addEventListener("click", () => { if (state) setMode(state.mode === "buy" ? "live" : "buy"); });
  document.getElementById("btnBuyM").addEventListener("click", () => { if (state) setMode(activeSheet === "buy" ? "live" : "buy"); });
  const muteToggle = () => { if (state) { state.muted = !state.muted; refreshHud(); save(); } };
  document.getElementById("btnMute").addEventListener("click", muteToggle);
  document.getElementById("btnMuteM").addEventListener("click", muteToggle);
  const newGame = () => {
    if (confirm("Starte et nytt spill? Lagret fremgang blir overskrevet.")) {
      try {
        const id = activeProfileId();
        if (id) localStorage.removeItem(profileSaveKey(id));
        localStorage.removeItem(SAVE_KEY);
        localStorage.removeItem(SAVE_KEY_V2);
      } catch (e) {}
      closeAllSheets();
      openStart(false);
    }
  };
  document.getElementById("btnNew").addEventListener("click", newGame);
  document.getElementById("btnNewM").addEventListener("click", newGame);
  document.getElementById("btnWork").addEventListener("click", () => { if (state) doWorkShift(); });
  document.getElementById("btnWorkD").addEventListener("click", () => { if (state) doWorkShift(); });
  document.getElementById("btnInvite").addEventListener("click", () => { if (state) inviteNeighbor(); });
  document.getElementById("btnInviteD").addEventListener("click", () => { if (state) inviteNeighbor(); });
  const fit = () => world.fitHouse();
  const focus = () => world.focusPerson("player");
  document.getElementById("btnFit").addEventListener("click", fit);
  document.getElementById("btnFitM").addEventListener("click", fit);
  document.getElementById("btnFitCam").addEventListener("click", fit);
  document.getElementById("btnFocus").addEventListener("click", focus);
  document.getElementById("btnFocusM").addEventListener("click", focus);
  document.getElementById("btnZoomIn").addEventListener("click", () => world.zoomBy(0.82));
  document.getElementById("btnZoomOut").addEventListener("click", () => world.zoomBy(1.22));
  document.getElementById("btnZoomInM").addEventListener("click", () => world.zoomBy(0.82));
  document.getElementById("btnZoomOutM").addEventListener("click", () => world.zoomBy(1.22));
  document.getElementById("btnSell").addEventListener("click", () => { if (selectedObj) sellObject(selectedObj); });
  const cancelPlace = () => {
    placing = null;
    world.setGhost(null);
    updatePlacePill();
    if (state) setMode("live");
  };
  document.getElementById("btnCancelPlace").addEventListener("click", cancelPlace);
  document.getElementById("btnCancelPlacePill").addEventListener("click", cancelPlace);
  document.getElementById("btnCloseCatalog").addEventListener("click", () => { if (state) setMode("live"); else closeAllSheets(); });
  document.getElementById("btnEndTalk").addEventListener("click", () => { applyConvoGain(); endConversation(); closeAllSheets(); });
  const familyOpen = () => { if (!state) return; if (activeSheet === "family") closeAllSheets(); else openFamily(); };
  document.getElementById("btnFamilyNeeds").addEventListener("click", familyOpen);
  document.getElementById("btnFamilyM").addEventListener("click", familyOpen);
  document.getElementById("btnFamilyD").addEventListener("click", familyOpen);
  document.getElementById("btnConfirmBaby").addEventListener("click", () => { if (state) confirmBabyName(); });
  document.getElementById("btnPregSkip").addEventListener("click", () => { if (state) skipPregnancy(); });
  document.getElementById("weddingBody").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-wedding]");
    if (btn && state) runWedding(btn.getAttribute("data-wedding"));
  });
  document.getElementById("familyBody").addEventListener("click", (e) => {
    if (!state) return;
    if (e.target.closest("#btnFamilyWedding")) openWeddingSheet(state.family.partnerId);
    if (e.target.closest("#btnFamilyBaby")) openBabySheet(state.family.partnerId);
    if (e.target.closest("#btnFamilyPregSkip")) skipPregnancy();
    const care = e.target.closest("[data-baby]");
    if (care) careBaby(care.getAttribute("data-baby"));
  });
  document.getElementById("btnCloseBank").addEventListener("click", closeAllSheets);
  document.querySelectorAll("[data-close-sheet]").forEach((b) => b.addEventListener("click", closeAllSheets));

  document.getElementById("btnActions").addEventListener("click", () => {
    if (!state) return;
    if (activeSheet === "actions") closeAllSheets();
    else { renderQuickActions(); openSheet("actions"); }
  });
  document.getElementById("btnTalk").addEventListener("click", () => {
    if (!state) return;
    if (activeSheet === "talk") closeAllSheets();
    else { renderTalkList(); openSheet("talk"); }
  });
  const bankOpen = () => { if (!state) return; if (activeSheet === "bank") closeAllSheets(); else openBank(); };
  document.getElementById("btnBank").addEventListener("click", bankOpen);
  document.getElementById("btnBankDesk").addEventListener("click", bankOpen);
  document.getElementById("btnBankTop").addEventListener("click", bankOpen);
  document.getElementById("btnBankNeeds").addEventListener("click", bankOpen);
  document.getElementById("btnWalkBank").addEventListener("click", () => { if (state) walkToBank(false); });
  document.getElementById("btnMore").addEventListener("click", () => {
    if (!state) return;
    if (activeSheet === "needs") closeAllSheets();
    else openSheet("needs");
  });
  document.getElementById("btnPortrait").addEventListener("click", () => { if (state) openSheet("needs"); });
  document.getElementById("btnPortraitDesk").addEventListener("click", () => { if (state) openSheet("needs"); });
  document.getElementById("btnMenu").addEventListener("click", () => {
    if (activeSheet === "menu") closeAllSheets();
    else openSheet("menu");
  });
  document.getElementById("btnCamSheet").addEventListener("click", () => {
    if (activeSheet === "cam") closeAllSheets();
    else openSheet("cam");
  });
  document.getElementById("bankSheet").addEventListener("click", (e) => { if (state) handleBankClick(e); });

  canvas.addEventListener("pointerdown", (e) => {
    pointer.down = true;
    pointer.moved = false;
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    pointer.t = performance.now();
  });
  canvas.addEventListener("pointermove", (e) => {
    if (pointer.down && Math.hypot(e.clientX - pointer.x, e.clientY - pointer.y) > 10) pointer.moved = true;
    if (state && placing) {
      const g = world.screenToGround(e.clientX, e.clientY);
      if (g) world.setGhost(placing, snap(g.x), snap(g.z), canPlace(placing, snap(g.x), snap(g.z)));
    }
  });
  canvas.addEventListener("pointerup", (e) => {
    if (!pointer.down) return;
    pointer.down = false;
    const dt = performance.now() - pointer.t;
    if (!pointer.moved && dt < 300) handleTap(e.clientX, e.clientY);
  });
  canvas.addEventListener("pointercancel", () => { pointer.down = false; });
  const onResize = () => { world.resize(); };
  window.addEventListener("resize", onResize);
  if (window.visualViewport) window.visualViewport.addEventListener("resize", onResize);
  document.addEventListener("gesturestart", (e) => e.preventDefault());
  document.addEventListener("click", (e) => {
    if (!e.target.closest("#actionMenu") && !e.target.closest("#world") && !e.target.closest("#peopleStrip") && !e.target.closest(".sheet")) hideMenu();
  });
}

function loop(ts) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, (ts - lastTs) / 1000 || 0.016);
  lastTs = ts;
  if (running && state) {
    let gameMins = 0;
    if (!state.paused) {
      gameMins = dt * 1.6 * state.speed;
      decayNeeds(gameMins);
      advanceTime(gameMins);
      checkConsequences();
    }
    startNextAction();
    tickPregnancy(gameMins);
    updateActor(playerActor(), dt, gameMins);
    updateNpcs(dt, gameMins);
    checkBankArrival();
    if (convo && convo.waitingWalk) {
      const p = playerActor();
      const n = actorById(convo.npcId);
      convo.waitT = (performance.now() - (convo.waitStarted || performance.now())) / 1000;
      if (p && n && convo.spot && convo.waitT > 2.2) {
        p.path = [];
        n.path = [];
        p.x = convo.spot.ax; p.z = convo.spot.az;
        n.x = convo.spot.bx; n.z = convo.spot.bz;
      }
      if (p && n && !p.path.length && !n.path.length) beginTalk();
      else world.syncPeople(state.actors, dt);
    }
    if (convo && !convo.waitingWalk) {
      const p = playerActor();
      const n = actorById(convo.npcId);
      holdPairFacing(p, n, convo.kissing ? 0.30 : (convo.gap || 0.68));
    }
    updateKissMoment(dt);
    world.syncPeople(state.actors, dt);
    if (state.family && state.family.baby && state.family.baby.stage === "toddler") {
      const kid = state.actors.find((a) => a.id === "child") || { x: 6.5 + Math.sin(performance.now() / 1400) * 0.8, z: 5.7, rot: 0, path: [] };
      world.syncToddler(kid);
    }
    if (convo && !convo.waitingWalk) world.frameConversation(false);
    uiTick += dt;
    if (uiTick > 0.15) {
      uiTick = 0;
      refreshHud();
    }
    if (toastTimer > 0) {
      toastTimer -= dt;
      if (toastTimer <= 0) document.getElementById("toast").hidden = true;
    }
    if (rippleTimer > 0) {
      rippleTimer -= dt;
      if (rippleTimer <= 0) document.getElementById("walkRipple").hidden = true;
    }
    if (!state.paused && Math.floor(ts / 4000) !== Math.floor((ts - dt * 1000) / 4000)) save();
  }
  world.render();
}

function renderProfileSheet() {
  const list = document.getElementById("profileList");
  if (!list) return;
  const profiles = readProfiles();
  const active = activeProfileId();
  list.innerHTML = "";
  if (!profiles.length) {
    list.innerHTML = "<p class='sheet-lead'>Ingen profiler ennå. Skriv et spillernavn og logg inn.</p>";
  }
  profiles.forEach((p) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "hud-btn" + (p.id === active ? "" : " ghost");
    b.textContent = p.name + (p.id === active ? " · aktiv" : "");
    b.addEventListener("click", () => {
      setActiveProfile(p.id);
      const dump = loadSave();
      closeAllSheets();
      if (dump) startGame(dump.sim || defaultSim(), dump);
      else openStart(false);
    });
    list.appendChild(b);
  });
}

function openProfileSheet() {
  openSheet("profile");
  renderProfileSheet();
  const input = document.getElementById("profileNameInput");
  if (input && state && state.sim) input.value = state.sim.name;
}

function boot() {
  migrateProfiles();
  buildCreator();
  bindUi();
  world.resize();
  world.fitHouse();
  const dump = loadSave();
  openStart(!!dump);
  requestAnimationFrame(loop);
}

window.SimLiv = {
  getState: () => state,
  startQuick: () => startGame(defaultSim()),
  inviteNeighbor,
  startTalk: (npcId, actionId) => startConversation(npcId, actionId || "chat"),
  chooseReply: (id) => chooseReply(id),
  focusSim: () => world.focusPerson("player"),
  focusPerson: (id) => world.focusPerson(id),
  fitHouse: () => world.fitHouse(),
  openSheet,
  closeAllSheets,
  openBank,
  setMode,
  world,
  setRomance: (id, n) => { relOf(id).romance = n; save(); },
  openFamily,
  runWedding,
  careBaby,
  confirmBabyName,
  celebrateBirthday,
  walkToBank: () => walkToBank(false),
  startPregnancy,
  skipPregnancy,
  tickPregnancy,
  setPregnantProgress: (n) => {
    if (!state.family.pregnancy) startPregnancy(state.family.partnerId || "henrik");
    if (state.family.pregnancy) {
      state.family.pregnancy.progress = Math.max(0, Math.min(1, n));
      tickPregnancy(0, true);
    }
  }
};

boot();
