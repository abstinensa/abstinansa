/* SimLiv Familie — Sims-style neighborhood multiplayer. */
import { FamilieWorld, modelFor, renderPreview } from "./js/world3d.js?v=4";

(function () {
  const SAVE_KEY = "simliv-familie-v1";
  const WORLD = { w: 1000, h: 780 };
  const ROOM = { w: 640, h: 700 };
  const SPEED = 168;
  const COLORS = ["#1aa38a", "#e27aa3", "#3a5f9a", "#c4922a", "#6b4a8b", "#d4784a"];
  const STYLES = [
    { id: "short", name: "Kort" },
    { id: "long", name: "Langt" },
    { id: "bun", name: "Knute" },
    { id: "cap", name: "Caps" }
  ];
  const SLOTS = [
    { id: "stine", name: "Stine", house: "stine", blurb: "Stines hus", color: "#1aa38a" },
    { id: "karoline", name: "Karoline", house: "karoline", blurb: "Rosa slott", color: "#e27aa3" },
    { id: "einar", name: "Einar", house: "sondre", blurb: "Sondre og Johannes hus", color: "#3a5f9a" },
    { id: "gjest", name: "Gjest", house: "stine", blurb: "4. spelar (Gjest)", color: "#c4922a" }
  ];
  const HOUSES = {
    stine: {
      id: "stine", name: "Stines hus", kind: "home",
      x: 70, y: 108, w: 250, h: 188, doorX: 195, doorY: 296,
      wall: "#f4efe4", floor: "#e7d3b0", roof: "#1aa38a", accent: "#14806c"
    },
    karoline: {
      id: "karoline", name: "Karolines rosa slott", kind: "castle",
      x: 680, y: 118, w: 260, h: 210, doorX: 810, doorY: 328,
      wall: "#ffe4ef", floor: "#f7c9db", roof: "#e27aa3", accent: "#c45380"
    },
    sondre: {
      id: "sondre", name: "Sondre og Johannes hus", kind: "home",
      x: 70, y: 500, w: 260, h: 196, doorX: 200, doorY: 696,
      wall: "#f3ead7", floor: "#d9c09a", roof: "#8a5a32", accent: "#6a4324"
    },
    bank: {
      id: "bank", name: "SimBanken", kind: "bank",
      x: 680, y: 500, w: 260, h: 196, doorX: 810, doorY: 696,
      wall: "#e7f6f1", floor: "#d5ebe3", roof: "#14806c", accent: "#c4922a"
    }
  };
  const CATALOG = [
    { id: "sofa", name: "Sofa", icon: "🛋️" },
    { id: "plant", name: "Plante", icon: "🪴" },
    { id: "lamp", name: "Lampe", icon: "💡" },
    { id: "rug", name: "Teppe", icon: "🟫" },
    { id: "table", name: "Bord", icon: "🪵" },
    { id: "painting", name: "Maleri", icon: "🖼️" },
    { id: "flowers", name: "Blomster", icon: "💐" },
    { id: "teddy", name: "Bamse", icon: "🧸" }
  ];
  const EMOJIS = ["👋", "❤️", "😂", "🎉", "🌸", "⭐", "🏦", "🏰"];
  const DEFAULT_DECOR = {
    stine: [
      { id: "stine-sofa", kind: "sofa", x: 180, y: 360 },
      { id: "stine-plant", kind: "plant", x: 500, y: 250 },
      { id: "stine-lamp", kind: "lamp", x: 120, y: 240 },
      { id: "stine-rug", kind: "rug", x: 320, y: 430 }
    ],
    karoline: [
      { id: "karo-rug", kind: "rug", x: 320, y: 400 },
      { id: "karo-flowers", kind: "flowers", x: 160, y: 260 },
      { id: "karo-teddy", kind: "teddy", x: 470, y: 430 },
      { id: "karo-sofa", kind: "sofa", x: 200, y: 500 }
    ],
    sondre: [
      { id: "son-table", kind: "table", x: 320, y: 360 },
      { id: "son-sofa", kind: "sofa", x: 180, y: 460 },
      { id: "son-paint", kind: "painting", x: 500, y: 230 }
    ],
    bank: [
      { id: "bank-table", kind: "table", x: 320, y: 340 },
      { id: "bank-plant", kind: "plant", x: 120, y: 250 }
    ]
  };

  const $ = (id) => document.getElementById(id);
  const lobby = $("lobby");
  const app = $("app");
  const canvas = $("world");
  let world3d = null;
  let previewBusy = false;

  let selectedSlot = "stine";
  let selectedColor = SLOTS[0].color;
  let selectedStyle = "short";
  let player = null;
  let remotes = {};
  let houses = cloneDecor(DEFAULT_DECOR);
  let keys = {};
  let pad = { up: false, down: false, left: false, right: false };
  let target = null;
  let placing = null;
  let cam = { x: 0, y: 0, scale: 1 };
  let lastTs = 0;
  let lastMoveSend = 0;
  let toastTimer = 0;
  let seenTx = {};
  let chat = [];
  let bubbles = [];
  let presence = [];
  let running = false;
  let loopId = 0;
  let showPad = false;
  let dpr = 1;
  let needs = { hunger: 72, energy: 80, fun: 64, social: 58, hygiene: 76 };
  let actionBusy = 0;
  const NEED_LABELS = { hunger: "Sult", energy: "Energi", fun: "Moro", social: "Sosialt", hygiene: "Hygiene" };

  function cloneDecor(src) {
    const out = {};
    Object.keys(src).forEach((k) => {
      out[k] = src[k].map((item) => Object.assign({}, item));
    });
    return out;
  }

  function uid() {
    return "p-" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
  }

  function todayStamp() {
    const d = new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }

  function loadSave() {
    try { return JSON.parse(localStorage.getItem(SAVE_KEY) || "null"); } catch (e) { return null; }
  }

  function persist() {
    if (!player) return;
    const data = {
      player: {
        id: player.id, slot: player.slot, name: player.name, color: player.color, style: player.style,
        money: player.money, loan: player.loan, lastBonus: player.lastBonus,
        x: player.x, y: player.y, zone: player.zone
      },
      houses: houses,
      chat: chat.slice(-40),
      seenTx: seenTx
    };
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(data)); } catch (e) {}
  }

  function formatSK(n) {
    return Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ") + " SK";
  }

  function toast(msg) {
    const el = $("toast");
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, 2400);
  }

  function houseById(id) { return HOUSES[id]; }

  function spawnFor(slotId) {
    const slot = SLOTS.find((s) => s.id === slotId) || SLOTS[0];
    const house = HOUSES[slot.house] || HOUSES.stine;
    return { x: house.doorX, y: house.doorY + 46, zone: "hood" };
  }

  function occupiedSlots() {
    const taken = {};
    presence.forEach((p) => {
      if (p.slot && (!player || p.id !== player.id)) taken[p.slot] = p.name || p.slot;
    });
    return taken;
  }

  function renderLobby() {
    const taken = occupiedSlots();
    $("slotGrid").innerHTML = SLOTS.map((slot) => {
      const label = slot.id === "gjest" ? "4. spelar (Gjest)" : slot.name;
      const busy = taken[slot.id] ? "<em>Pålogga: " + escapeHtml(taken[slot.id]) + "</em>" : "<span>" + slot.blurb + "</span>";
      return '<button type="button" class="slot-card' + (selectedSlot === slot.id ? " is-on" : "") + '" data-slot="' + slot.id + '" role="option" aria-selected="' + (selectedSlot === slot.id) + '">' +
        '<div class="slot-top"><i class="slot-avatar" style="background:' + slot.color + '">' + label.charAt(0) + "</i><strong>" + label + "</strong></div>" +
        busy + "</button>";
    }).join("");
    $("colorSwatches").innerHTML = COLORS.map((c) =>
      '<button type="button" class="swatch' + (selectedColor === c ? " is-on" : "") + '" data-color="' + c + '" style="background:' + c + '" aria-label="Farge"></button>'
    ).join("");
    $("stylePicks").innerHTML = STYLES.map((s) =>
      '<button type="button" data-style="' + s.id + '" class="' + (selectedStyle === s.id ? "is-on" : "") + '">' + s.name + "</button>"
    ).join("");
    $("guestNameWrap").hidden = selectedSlot !== "gjest";
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
  }

  function closeSheets() {
    ["chatSheet", "reactSheet", "decorSheet", "bankSheet", "menuSheet"].forEach((id) => { $(id).hidden = true; });
  }

  function openSheet(id) {
    closeSheets();
    $(id).hidden = false;
  }

  function setLive(connected, text, count) {
    const pill = $("livePill");
    pill.classList.toggle("is-live", !!connected);
    pill.classList.toggle("is-off", !connected);
    const n = typeof count === "number" ? count : Math.max(1, presence.length || 1);
    $("liveText").textContent = connected ? ("Live · " + n + " pålogga") : (text || "Frakoblet · lokalt");
  }

  function renderOnline() {
    const people = presence.length ? presence : (player ? [player] : []);
    $("onlineRow").innerHTML = people.map((p) =>
      '<span class="online-chip"><i style="background:' + (p.color || "#1aa38a") + '"></i>' + escapeHtml(p.name || "Spiller") + "</span>"
    ).join("");
  }

  function updateHud() {
    if (!player) return;
    $("playerName").textContent = player.name;
    $("zoneLabel").textContent = player.zone === "hood" ? "Nabolaget" : (houseById(player.zone) || {}).name || "Inne";
    $("moneyLabel").textContent = formatSK(player.money);
    $("bankBalance").textContent = formatSK(player.money);
    $("loanNote").textContent = player.loan > 0 ? ("Mini-lån: " + formatSK(player.loan) + " å betale tilbake.") : "Ingen mini-lån akkurat nå.";
    $("btnExit").hidden = player.zone === "hood";
    document.querySelector(".dock").classList.toggle("has-exit", player.zone !== "hood");
    $("hint").textContent = player.zone === "hood"
      ? "Trykk for å gå · gå til en dør for å komme inn"
      : (player.zone === "bank" ? "Snakk med Arve i skranken · Ut tar deg tilbake" : "Pynt rommet · Ut tar deg tilbake");
    fillTransferTargets();
  }

  function fillTransferTargets() {
    const sel = $("xferTo");
    const opts = SLOTS.filter((s) => !player || s.id !== player.slot).map((s) => {
      const online = presence.find((p) => p.slot === s.id);
      const label = (s.id === "gjest" ? "Gjest" : s.name) + (online ? " · pålogga" : "");
      return '<option value="' + s.id + '">' + label + "</option>";
    });
    sel.innerHTML = opts.join("");
  }

  function resize() {
    if (world3d) world3d.resize();
  }

  function viewSize() {
    return { w: canvas.clientWidth, h: canvas.clientHeight };
  }

  function worldSize() {
    return player && player.zone !== "hood" ? ROOM : WORLD;
  }

  function updateCamera() {
    if (!player) return;
    const view = viewSize();
    const world = worldSize();
    const fit = Math.min(view.w / world.w, view.h / world.h);
    if (player.zone !== "hood") {
      cam.scale = fit;
      cam.x = (world.w - view.w / cam.scale) / 2;
      cam.y = (world.h - view.h / cam.scale) / 2;
      return;
    }
    cam.scale = Math.max(fit, Math.min(view.w / 560, view.h / 460));
    cam.x = player.x - view.w / (2 * cam.scale);
    cam.y = player.y - view.h / (2 * cam.scale);
    const maxX = Math.max(0, world.w - view.w / cam.scale);
    const maxY = Math.max(0, world.h - view.h / cam.scale);
    cam.x = Math.max(0, Math.min(maxX, cam.x));
    cam.y = Math.max(0, Math.min(maxY, cam.y));
    if (world.w * cam.scale < view.w) cam.x = (world.w - view.w / cam.scale) / 2;
    if (world.h * cam.scale < view.h) cam.y = (world.h - view.h / cam.scale) / 2;
  }

  function screenToWorld(sx, sy) {
    if (!world3d) return { x: 500, y: 390 };
    const rect = canvas.getBoundingClientRect();
    return world3d.hitGround(rect.left + sx, rect.top + sy) || { x: player ? player.x : 500, y: player ? player.y : 390 };
  }

  function worldToScreen(x, y) {
    if (!world3d) return { x: 0, y: 0 };
    return world3d.project(x, y, player ? player.zone : "hood");
  }

  function blockedHood(x, y) {
    if (x < 24 || y < 24 || x > WORLD.w - 24 || y > WORLD.h - 24) return true;
    return Object.keys(HOUSES).some((id) => {
      const h = HOUSES[id];
      const inside = x > h.x + 8 && x < h.x + h.w - 8 && y > h.y + 8 && y < h.y + h.h - 8;
      const door = Math.hypot(x - h.doorX, y - h.doorY) < 28;
      return inside && !door;
    });
  }

  function blockedRoom(x, y) {
    if (x < 46 || y < 100 || x > ROOM.w - 46 || y > ROOM.h - 42) return true;
    if (player && player.zone === "bank" && x > 188 && x < 452 && y > 236 && y < 338) return true;
    return false;
  }

  function blocked(x, y) {
    return player.zone === "hood" ? blockedHood(x, y) : blockedRoom(x, y);
  }

  function tryMove(nx, ny) {
    if (!blocked(nx, player.y)) player.x = nx;
    if (!blocked(player.x, ny)) player.y = ny;
  }

  function nearestDoor() {
    if (!player || player.zone !== "hood") return null;
    let best = null;
    let bestD = 64;
    Object.keys(HOUSES).forEach((id) => {
      const h = HOUSES[id];
      const d = Math.hypot(player.x - h.doorX, player.y - h.doorY);
      if (d < bestD) { bestD = d; best = h; }
    });
    return best;
  }

  function nearArve() {
    return player && player.zone === "bank" && Math.hypot(player.x - 320, player.y - 230) < 90;
  }

  function enterHouse(id) {
    const house = HOUSES[id];
    if (!house || !player) return;
    player.zone = id;
    player.x = 320;
    player.y = 540;
    target = null;
    updateHud();
    persist();
    broadcastMove(true);
    if (world3d) {
      world3d.setZone(id, house.kind, houses[id]);
      world3d.spawnPerson({ id: player.id, model: modelFor(player.slot, player.style), tint: player.color, x: player.x, y: player.y, zone: id });
      if (id === "bank") world3d.spawnPerson({ id: "arve", model: "jonas", tint: "#243040", x: 250, y: 470, zone: "bank" });
    }
    toast("Du er inne i " + house.name);
    if (id === "bank") {
      addBubble("arve", "Hei! Jeg er Arve. Velkommen til SimBanken.", 320, 210);
      $("arveLine").textContent = "Hei! Jeg er Arve. Velkommen til SimBanken.";
    }
  }

  function exitHouse() {
    if (!player || player.zone === "hood") return;
    const house = HOUSES[player.zone];
    player.zone = "hood";
    player.x = house.doorX;
    player.y = house.doorY + 46;
    target = null;
    placing = null;
    $("placePill").hidden = true;
    updateHud();
    persist();
    broadcastMove(true);
    if (world3d) {
      world3d.setZone("hood");
      world3d.spawnPerson({ id: player.id, model: modelFor(player.slot, player.style), tint: player.color, x: player.x, y: player.y, zone: "hood" });
    }
  }

  function addBubble(ownerId, text, x, y) {
    bubbles.push({ ownerId: ownerId, text: text, x: x, y: y, until: performance.now() + 3800 });
  }

  function pushChat(entry) {
    chat.push(entry);
    if (chat.length > 50) chat = chat.slice(-50);
    renderChat();
  }

  function renderChat() {
    $("chatLog").innerHTML = chat.map((m) =>
      '<div class="chat-line"><strong>' + escapeHtml(m.name) + ":</strong> " + escapeHtml(m.text) + "</div>"
    ).join("") || '<p class="sheet-lead">Ingen meldinger ennå. Si hei!</p>';
    $("chatLog").scrollTop = $("chatLog").scrollHeight;
  }

  function renderCatalog() {
    const inside = player && player.zone !== "hood";
    $("decorLead").textContent = inside
      ? "Velg en ting og trykk i rommet. Pynten deles med de andre."
      : "Gå inn i et hus for å plassere møbler og pynt.";
    $("catalog").innerHTML = CATALOG.map((item) =>
      '<button type="button" data-kind="' + item.id + '"' + (inside ? "" : " disabled") + ">" + item.icon + " " + item.name + "</button>"
    ).join("");
  }

  function placeItem(kind, x, y) {
    if (!player || player.zone === "hood") return;
    const list = houses[player.zone] || (houses[player.zone] = []);
    list.push({ id: player.id + "-" + Date.now(), kind: kind, x: x, y: y, t: Date.now() });
    placing = null;
    $("placePill").hidden = true;
    persist();
    FamilieNet.send("decor", { house: player.zone, items: list, t: Date.now() });
    toast("Pyntet " + houseById(player.zone).name);
  }

  function applyDecor(house, items) {
    if (!house || !Array.isArray(items)) return;
    houses[house] = items.map((item) => Object.assign({}, item));
    persist();
  }

  function snapshot() {
    return { houses: houses, t: Date.now(), from: player && player.id };
  }

  function mergeSnapshot(data) {
    if (!data || !data.houses) return;
    Object.keys(data.houses).forEach((id) => {
      const incoming = data.houses[id] || [];
      const local = houses[id] || [];
      if (incoming.length >= local.length) houses[id] = incoming.map((item) => Object.assign({}, item));
    });
    persist();
  }

  function selfPresence() {
    return {
      id: player.id,
      slot: player.slot,
      name: player.name,
      color: player.color,
      style: player.style,
      zone: player.zone,
      x: Math.round(player.x),
      y: Math.round(player.y)
    };
  }

  function broadcastMove(force) {
    if (!player) return;
    const now = performance.now();
    if (!force && now - lastMoveSend < 80) return;
    lastMoveSend = now;
    FamilieNet.track(selfPresence(), force);
    FamilieNet.send("move", selfPresence());
  }

  function drawRoundRect(x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function drawHood() {
    const g = ctx.createLinearGradient(0, 0, 0, WORLD.h);
    g.addColorStop(0, "#b7e0c4");
    g.addColorStop(1, "#8ec9a4");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, WORLD.w, WORLD.h);

    ctx.fillStyle = "#e6d3ae";
    drawRoundRect(468, 36, 64, 708, 28); ctx.fill();
    drawRoundRect(36, 356, 928, 60, 28); ctx.fill();
    ctx.fillStyle = "#f3e6c8";
    drawRoundRect(478, 46, 44, 688, 20); ctx.fill();
    drawRoundRect(46, 366, 908, 40, 20); ctx.fill();

    ctx.fillStyle = "#6aa9c9";
    ctx.beginPath();
    ctx.ellipse(500, 388, 58, 50, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#8ecae6";
    ctx.beginPath();
    ctx.ellipse(500, 388, 42, 36, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#d7f1fb";
    ctx.beginPath();
    ctx.ellipse(500, 384, 22, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.globalAlpha = 0.7;
    ctx.beginPath();
    ctx.arc(490, 376, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#c4922a";
    ctx.beginPath();
    ctx.arc(500, 388, 6, 0, Math.PI * 2);
    ctx.fill();

    drawTree(48, 340);
    drawTree(940, 330);
    drawTree(430, 78);
    drawTree(560, 720);
    drawHedge(330, 300);
    drawHedge(640, 300);
    drawFlower(430, 330, "#f2a0c0");
    drawFlower(560, 430, "#f0d36a");
    drawFlower(450, 450, "#ffffff");
    drawFlower(548, 338, "#e27aa3");
    drawFlower(412, 428, "#fff4c2");

    Object.keys(HOUSES).forEach((id) => drawBuilding(HOUSES[id]));
  }

  function drawTree(x, y) {
    ctx.fillStyle = "rgba(29,51,64,0.12)";
    ctx.beginPath();
    ctx.ellipse(x, y + 24, 16, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#7a5230";
    ctx.fillRect(x - 5, y, 10, 24);
    ctx.fillStyle = "#2f8f5b";
    ctx.beginPath();
    ctx.arc(x, y - 8, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#3dcc6e";
    ctx.beginPath();
    ctx.arc(x - 10, y - 2, 13, 0, Math.PI * 2);
    ctx.arc(x + 11, y - 4, 12, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawHedge(x, y) {
    ctx.fillStyle = "#3d8f62";
    drawRoundRect(x, y, 54, 16, 8); ctx.fill();
    ctx.fillStyle = "#57b57a";
    drawRoundRect(x + 4, y + 3, 20, 8, 4); ctx.fill();
  }

  function drawFlower(x, y, color) {
    ctx.fillStyle = "#3d8f62";
    ctx.fillRect(x - 1, y, 2, 8);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f6e27a";
    ctx.beginPath();
    ctx.arc(x, y, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawWindow(x, y) {
    ctx.fillStyle = "#d7f1fb";
    drawRoundRect(x, y, 38, 32, 6); ctx.fill();
    ctx.strokeStyle = "rgba(29,51,64,0.18)";
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 18, y + 2, 1, 28);
    ctx.fillStyle = "rgba(255,255,255,0.7)";
    ctx.fillRect(x + 4, y + 4, 10, 8);
  }

  function drawBuilding(h) {
    ctx.fillStyle = "rgba(29,51,64,0.14)";
    drawRoundRect(h.x + 10, h.y + 16, h.w, h.h, 18);
    ctx.fill();

    ctx.fillStyle = h.kind === "castle" ? "#f8d5e4" : "#d7ead0";
    drawRoundRect(h.x - 10, h.y + h.h - 18, h.w + 20, 28, 12); ctx.fill();

    if (h.kind === "castle") {
      ctx.fillStyle = "#f4b6cf";
      ctx.fillRect(h.x + 16, h.y - 34, 40, 86);
      ctx.fillRect(h.x + h.w - 56, h.y - 34, 40, 86);
      ctx.fillStyle = h.roof;
      ctx.beginPath();
      ctx.moveTo(h.x + 12, h.y - 34);
      ctx.lineTo(h.x + 36, h.y - 68);
      ctx.lineTo(h.x + 60, h.y - 34);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(h.x + h.w - 60, h.y - 34);
      ctx.lineTo(h.x + h.w - 36, h.y - 68);
      ctx.lineTo(h.x + h.w - 12, h.y - 34);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.fillRect(h.x + 34, h.y - 78, 3, 16);
      ctx.fillStyle = "#e27aa3";
      ctx.beginPath();
      ctx.moveTo(h.x + 37, h.y - 78);
      ctx.lineTo(h.x + 52, h.y - 72);
      ctx.lineTo(h.x + 37, h.y - 66);
      ctx.fill();
    } else if (h.kind !== "bank") {
      ctx.fillStyle = "#b08968";
      ctx.fillRect(h.x + h.w - 52, h.y - 6, 16, 28);
    }

    ctx.fillStyle = h.wall;
    drawRoundRect(h.x, h.y + 28, h.w, h.h - 28, 16);
    ctx.fill();
    ctx.fillStyle = h.roof;
    ctx.beginPath();
    ctx.moveTo(h.x - 10, h.y + 42);
    ctx.lineTo(h.x + h.w / 2, h.y - 10);
    ctx.lineTo(h.x + h.w + 10, h.y + 42);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.18)";
    ctx.beginPath();
    ctx.moveTo(h.x + h.w / 2, h.y - 10);
    ctx.lineTo(h.x + h.w + 10, h.y + 42);
    ctx.lineTo(h.x + h.w / 2, h.y + 42);
    ctx.fill();

    drawWindow(h.x + 26, h.y + 78);
    drawWindow(h.x + h.w - 64, h.y + 78);
    ctx.fillStyle = h.accent;
    drawRoundRect(h.doorX - 18, h.y + h.h - 56, 36, 56, 8); ctx.fill();
    ctx.fillStyle = "#f6e27a";
    ctx.beginPath();
    ctx.arc(h.doorX + 10, h.y + h.h - 28, 2.4, 0, Math.PI * 2);
    ctx.fill();

    if (h.kind === "bank") {
      ctx.fillStyle = "#c4922a";
      ctx.fillRect(h.x + 18, h.y + 54, h.w - 36, 10);
      ctx.fillStyle = "#fff";
      ctx.font = "700 13px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("SIMBANKEN", h.x + h.w / 2, h.y + 84);
      ctx.fillStyle = "#efe6c8";
      ctx.fillRect(h.x + 22, h.y + h.h - 70, 12, 42);
      ctx.fillRect(h.x + h.w - 34, h.y + h.h - 70, 12, 42);
    }

    ctx.fillStyle = "rgba(255,255,255,0.92)";
    const label = h.name;
    ctx.font = "700 15px sans-serif";
    const tw = ctx.measureText(label).width;
    drawRoundRect(h.x + h.w / 2 - tw / 2 - 10, h.y - (h.kind === "castle" ? 92 : 36), tw + 20, 24, 12);
    ctx.fill();
    ctx.fillStyle = "#1d3340";
    ctx.textAlign = "center";
    ctx.fillText(label, h.x + h.w / 2, h.y - (h.kind === "castle" ? 75 : 19));
  }

  function drawRoom() {
    const house = houseById(player.zone);
    ctx.fillStyle = house.kind === "castle" ? "#f7d0e0" : house.floor;
    ctx.fillRect(0, 0, ROOM.w, ROOM.h);
    ctx.fillStyle = house.wall;
    ctx.fillRect(0, 0, ROOM.w, 92);
    ctx.fillStyle = house.accent;
    ctx.fillRect(0, 88, ROOM.w, 8);
    drawWindow(70, 28);
    drawWindow(ROOM.w - 110, 28);
    if (house.kind === "castle") {
      ctx.fillStyle = "#e27aa3";
      ctx.beginPath();
      ctx.moveTo(300, 24); ctx.lineTo(320, 48); ctx.lineTo(340, 24); ctx.lineTo(320, 18);
      ctx.fill();
    }
    ctx.fillStyle = "#1d3340";
    ctx.font = "700 22px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(house.name, ROOM.w / 2, 58);

    ctx.fillStyle = "rgba(255,255,255,0.28)";
    drawRoundRect(70, 150, ROOM.w - 140, 210, 24); ctx.fill();

    ctx.fillStyle = house.accent;
    drawRoundRect(ROOM.w / 2 - 24, ROOM.h - 40, 48, 40, 8); ctx.fill();

    if (player.zone === "bank") {
      ctx.fillStyle = "#c4922a";
      drawRoundRect(210, 248, 220, 28, 8); ctx.fill();
      ctx.fillStyle = "#fff8e8";
      drawRoundRect(200, 268, 240, 54, 10); ctx.fill();
      ctx.fillStyle = "#14806c";
      ctx.font = "700 14px sans-serif";
      ctx.fillText("Skranke", 320, 300);
    }

    (houses[player.zone] || []).forEach(drawFurniture);

    if (player.zone === "bank") drawPerson({
      id: "arve", x: 320, y: 230, name: "Arve", color: "#1aa38a", style: "short"
    }, false);
  }

  function drawFurniture(item) {
    const x = item.x;
    const y = item.y;
    ctx.save();
    ctx.translate(x, y);
    if (item.kind === "sofa") {
      ctx.fillStyle = "#c45c6a";
      drawRoundRect(-42, -20, 84, 40, 12); ctx.fill();
      ctx.fillStyle = "#e08a96";
      drawRoundRect(-34, -12, 30, 18, 8); ctx.fill();
      drawRoundRect(4, -12, 30, 18, 8); ctx.fill();
    } else if (item.kind === "plant") {
      ctx.fillStyle = "#8a5a32";
      drawRoundRect(-10, 6, 20, 16, 4); ctx.fill();
      ctx.fillStyle = "#2f8f5b";
      ctx.beginPath(); ctx.arc(0, -6, 16, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#3dcc6e";
      ctx.beginPath(); ctx.arc(-8, 0, 9, 0, Math.PI * 2); ctx.fill();
    } else if (item.kind === "lamp") {
      ctx.fillStyle = "#c4922a";
      ctx.fillRect(-3, -2, 6, 26);
      ctx.beginPath(); ctx.moveTo(-16, -2); ctx.lineTo(16, -2); ctx.lineTo(10, -22); ctx.lineTo(-10, -22); ctx.fill();
    } else if (item.kind === "rug") {
      ctx.fillStyle = "rgba(226,122,163,0.55)";
      drawRoundRect(-52, -28, 104, 56, 20); ctx.fill();
    } else if (item.kind === "table") {
      ctx.fillStyle = "#8a5a32";
      drawRoundRect(-32, -18, 64, 36, 8); ctx.fill();
      ctx.fillStyle = "#c4a574";
      drawRoundRect(-24, -12, 48, 22, 6); ctx.fill();
    } else if (item.kind === "painting") {
      ctx.fillStyle = "#fff";
      ctx.fillRect(-22, -20, 44, 34);
      ctx.strokeStyle = "#c4922a";
      ctx.lineWidth = 3;
      ctx.strokeRect(-22, -20, 44, 34);
      ctx.fillStyle = "#8ecae6";
      ctx.fillRect(-16, -14, 32, 16);
    } else if (item.kind === "flowers") {
      ctx.fillStyle = "#e27aa3";
      ctx.beginPath(); ctx.arc(-8, -4, 8, 0, Math.PI * 2); ctx.arc(8, -4, 8, 0, Math.PI * 2); ctx.arc(0, -12, 8, 0, Math.PI * 2); ctx.fill();
    } else if (item.kind === "teddy") {
      ctx.fillStyle = "#c4922a";
      ctx.beginPath(); ctx.arc(0, 2, 14, 0, Math.PI * 2); ctx.arc(-10, -12, 7, 0, Math.PI * 2); ctx.arc(10, -12, 7, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  function drawPerson(p, isSelf) {
    const x = p.x;
    const y = p.y;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = "rgba(29,51,64,0.16)";
    ctx.beginPath();
    ctx.ellipse(0, 20, 16, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#3d4a52";
    drawRoundRect(-9, 12, 7, 8, 2); ctx.fill();
    drawRoundRect(2, 12, 7, 8, 2); ctx.fill();
    ctx.fillStyle = p.color || "#1aa38a";
    drawRoundRect(-13, -4, 26, 22, 9); ctx.fill();
    ctx.fillRect(-18, 0, 6, 12);
    ctx.fillRect(12, 0, 6, 12);
    ctx.fillStyle = "#f3d2b3";
    ctx.beginPath(); ctx.arc(0, -16, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = hairColor(p);
    if (p.style === "long") {
      ctx.beginPath(); ctx.ellipse(0, -14, 14, 16, 0, Math.PI, 0); ctx.fill();
      ctx.fillRect(-14, -16, 6, 18);
      ctx.fillRect(8, -16, 6, 18);
    } else if (p.style === "bun") {
      ctx.beginPath(); ctx.arc(0, -28, 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillRect(-13, -24, 26, 10);
    } else if (p.style === "cap") {
      ctx.fillStyle = p.color || "#1aa38a";
      ctx.fillRect(-14, -26, 28, 9);
      ctx.fillRect(6, -21, 14, 4);
    } else {
      ctx.fillRect(-13, -26, 26, 12);
    }
    ctx.fillStyle = "#1d3340";
    ctx.beginPath(); ctx.arc(-4.5, -16, 1.7, 0, Math.PI * 2); ctx.arc(4.5, -16, 1.7, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#c47b6a";
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(0, -12, 4, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    if (isSelf) {
      ctx.fillStyle = "#1aa38a";
      ctx.beginPath();
      ctx.moveTo(0, -50);
      ctx.lineTo(8, -38);
      ctx.lineTo(0, -26);
      ctx.lineTo(-8, -38);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = "rgba(255,255,255,0.92)";
    ctx.font = "700 12px sans-serif";
    const nw = ctx.measureText(p.name || "").width;
    drawRoundRect(-nw / 2 - 6, 26, nw + 12, 16, 8); ctx.fill();
    ctx.fillStyle = "#1d3340";
    ctx.textAlign = "center";
    ctx.fillText(p.name || "", 0, 38);
    ctx.restore();
  }

  function hairColor(p) {
    if (p.id === "arve" || p.name === "Arve") return "#5b4636";
    if (p.style === "long") return "#6b3f2a";
    return "#3f2a22";
  }

  function drawBubblesDom() {
    const layer = $("bubbles");
    const now = performance.now();
    bubbles = bubbles.filter((b) => b.until > now);
    const people = currentPeople();
    layer.innerHTML = bubbles.map((b) => {
      const owner = people.find((p) => p.id === b.ownerId || p.slot === b.ownerId);
      const x = owner ? owner.x : b.x;
      const y = owner ? owner.y : b.y;
      if (owner && player && owner.zone && owner.zone !== player.zone && b.ownerId !== "arve") return "";
      const s = worldToScreen(x, y - 28);
      return '<div class="bubble" style="left:' + s.x + "px;top:" + s.y + 'px">' + escapeHtml(b.text) + "</div>";
    }).join("");
  }

  function currentPeople() {
    const list = [];
    if (player) list.push(player);
    Object.keys(remotes).forEach((id) => list.push(remotes[id]));
    return list;
  }

  function renderNeeds() {
    const box = $("needsHud");
    if (!box) return;
    box.innerHTML = Object.keys(NEED_LABELS).map((k) => {
      const v = Math.round(needs[k]);
      const tone = v >= 60 ? "ok" : v >= 35 ? "mid" : "low";
      return '<div class="need"><span>' + NEED_LABELS[k] + '</span><i class="' + tone + '"><b style="width:' + v + '%"></b></i></div>';
    }).join("");
  }

  function render() {
    if (!player || !world3d) return;
    const people = currentPeople().filter((p) => p.zone === player.zone || p.id === player.id);
    if (player.zone === "bank") people.push({ id: "arve", x: 250, y: 470, zone: "bank", slot: "arve", style: "short", color: "#243040" });
    world3d.selfId = player.id;
    world3d.updatePeople(people, 0.016);
    world3d.follow(player.x, player.y, player.zone);
    world3d.tickFountain(performance.now() / 1000);
    world3d.render();
    drawBubblesDom();
    renderNeeds();

    const door = nearestDoor();
    const pill = $("nearPill");
    if (door) {
      pill.hidden = false;
      $("nearText").textContent = door.name;
    } else if (nearArve()) {
      pill.hidden = false;
      $("nearText").textContent = "Arve i SimBanken";
      $("btnEnter").textContent = "Snakk";
    } else {
      pill.hidden = true;
      $("btnEnter").textContent = "Gå inn";
    }
  }

  function tick(ts) {
    if (!running) return;
    const myLoop = loopId;
    const dt = Math.min(0.05, (ts - lastTs) / 1000 || 0.016);
    lastTs = ts;
    if (player) {
      let dx = 0;
      let dy = 0;
      if (keys.ArrowLeft || keys.a || keys.A || pad.left) dx -= 1;
      if (keys.ArrowRight || keys.d || keys.D || pad.right) dx += 1;
      if (keys.ArrowUp || keys.w || keys.W || pad.up) dy -= 1;
      if (keys.ArrowDown || keys.s || keys.S || pad.down) dy += 1;
      if (dx || dy) {
        target = null;
        const len = Math.hypot(dx, dy) || 1;
        tryMove(player.x + (dx / len) * SPEED * dt, player.y + (dy / len) * SPEED * dt);
        broadcastMove(false);
      } else if (target) {
        const vx = target.x - player.x;
        const vy = target.y - player.y;
        const dist = Math.hypot(vx, vy);
        if (dist < 4) target = null;
        else {
          tryMove(player.x + (vx / dist) * SPEED * dt, player.y + (vy / dist) * SPEED * dt);
          broadcastMove(false);
        }
      }
      Object.keys(remotes).forEach((id) => {
        const r = remotes[id];
        if (r.tx != null) {
          r.x += (r.tx - r.x) * 0.18;
          r.y += (r.ty - r.y) * 0.18;
        }
      });
      needs.hunger = Math.max(0, needs.hunger - dt * 0.35);
      needs.energy = Math.max(0, needs.energy - dt * 0.22);
      needs.fun = Math.max(0, needs.fun - dt * 0.28);
      needs.social = Math.max(0, needs.social - dt * 0.2);
      needs.hygiene = Math.max(0, needs.hygiene - dt * 0.18);
      if (actionBusy > 0) actionBusy -= dt;
    }
    render();
    $("hint").hidden = showPad || !$("toast").hidden || !$("nearPill").hidden || !$("placePill").hidden;
    if (running && myLoop === loopId) requestAnimationFrame(tick);
  }

  function applyRemoteMove(p) {
    if (!p || !p.id || (player && p.id === player.id)) return;
    const cur = remotes[p.id] || { id: p.id };
    remotes[p.id] = Object.assign(cur, p, { tx: p.x, ty: p.y, x: cur.x == null ? p.x : cur.x, y: cur.y == null ? p.y : cur.y });
  }

  function handleNetEvent(evt) {
    const payload = evt.payload || {};
    if (evt.type === "move") applyRemoteMove(payload);
    if (evt.type === "chat" && payload.text) {
      pushChat(payload);
      addBubble(payload.id, payload.text, payload.x, payload.y);
    }
    if (evt.type === "bubble" && payload.text) addBubble(payload.id, payload.text, payload.x, payload.y);
    if (evt.type === "decor") applyDecor(payload.house, payload.items);
    if (evt.type === "sync_request" && player && payload.id !== player.id) {
      FamilieNet.send("sync_snapshot", snapshot());
    }
    if (evt.type === "sync_snapshot") mergeSnapshot(payload);
    if (evt.type === "transfer") receiveTransfer(payload);
  }

  function receiveTransfer(payload) {
    if (!player || !payload || !payload.txId || seenTx[payload.txId]) return;
    seenTx[payload.txId] = 1;
    if (payload.toSlot === player.slot) {
      player.money += payload.amount;
      updateHud();
      persist();
      toast(payload.fromName + " sendte deg " + formatSK(payload.amount));
      pushChat({ name: "SimBanken", text: payload.fromName + " sendte " + formatSK(payload.amount) + " til " + player.name });
    }
  }

  function sendChat(text) {
    const clean = String(text || "").trim().slice(0, 80);
    if (!clean || !player) return;
    const msg = { id: player.id, name: player.name, text: clean, x: player.x, y: player.y, zone: player.zone };
    pushChat(msg);
    addBubble(player.id, clean, player.x, player.y);
    FamilieNet.send("chat", msg);
    persist();
  }

  function sendEmoji(emoji) {
    if (!player) return;
    sendChat(emoji);
    closeSheets();
  }

  async function join() {
    const slot = SLOTS.find((s) => s.id === selectedSlot) || SLOTS[0];
    const guest = ($("guestName").value || "").trim().slice(0, 16);
    const name = slot.id === "gjest" ? (guest || "Gjest") : slot.name;
    const saved = loadSave();
    const spawn = spawnFor(slot.id);
    const reuse = saved && saved.player && saved.player.slot === slot.id;
    player = {
      id: reuse ? saved.player.id : uid(),
      slot: slot.id,
      name: name,
      color: selectedColor,
      style: selectedStyle,
      money: reuse ? saved.player.money : 400,
      loan: reuse ? saved.player.loan || 0 : 0,
      lastBonus: reuse ? saved.player.lastBonus || "" : "",
      x: reuse && saved.player.zone === "hood" ? saved.player.x : spawn.x,
      y: reuse && saved.player.zone === "hood" ? saved.player.y : spawn.y,
      zone: reuse ? saved.player.zone || "hood" : "hood"
    };
    if (saved && saved.houses) {
      houses = cloneDecor(DEFAULT_DECOR);
      Object.keys(saved.houses).forEach((id) => {
        if (Array.isArray(saved.houses[id])) houses[id] = saved.houses[id].map((item) => Object.assign({}, item));
      });
    }
    if (saved && saved.chat) chat = saved.chat;
    if (saved && saved.seenTx) seenTx = saved.seenTx;
    lobby.hidden = true;
    app.hidden = false;
    document.body.classList.add("playing");
    if (!world3d) world3d = new FamilieWorld(canvas);
    world3d.setZone(player.zone, (houseById(player.zone) || {}).kind, houses[player.zone]);
    await world3d.spawnPerson({
      id: player.id,
      model: modelFor(player.slot, player.style),
      tint: player.color,
      x: player.x,
      y: player.y,
      zone: player.zone
    });
    if (player.zone === "bank") {
      await world3d.spawnPerson({ id: "arve", model: "jonas", tint: "#243040", x: 250, y: 470, zone: "bank" });
    }
    resize();
    updateHud();
    renderChat();
    renderCatalog();
    persist();
    running = true;
    loopId += 1;
    lastTs = performance.now();
    requestAnimationFrame(tick);
    setLive(false, "Kobler til …", 1);
    const ok = await FamilieNet.connect(selfPresence());
    setLive(ok, ok ? "Live" : "Frakoblet · lokalt", 1);
    renderOnline();
  }

  async function leave() {
    running = false;
    loopId += 1;
    await FamilieNet.disconnect();
    player = null;
    remotes = {};
    app.hidden = true;
    lobby.hidden = false;
    document.body.classList.remove("playing");
    closeSheets();
    renderLobby();
  }

  function bind() {
    $("slotGrid").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-slot]");
      if (!btn) return;
      selectedSlot = btn.getAttribute("data-slot");
      const slot = SLOTS.find((s) => s.id === selectedSlot);
      if (slot) selectedColor = slot.color;
      renderLobby();
      refreshPreview();
    });
    $("colorSwatches").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-color]");
      if (!btn) return;
      selectedColor = btn.getAttribute("data-color");
      renderLobby();
      refreshPreview();
    });
    $("stylePicks").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-style]");
      if (!btn) return;
      selectedStyle = btn.getAttribute("data-style");
      renderLobby();
      refreshPreview();
    });
    $("pieMenu").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-pie]");
      if (btn) runPie(btn.getAttribute("data-pie"), btn.getAttribute("data-house"));
    });
    canvas.addEventListener("pointerdown", () => { canvas._dragged = false; canvas._px = null; });
    canvas.addEventListener("pointermove", (e) => {
      if (canvas._px == null) canvas._px = { x: e.clientX, y: e.clientY };
      if (Math.hypot(e.clientX - canvas._px.x, e.clientY - canvas._px.y) > 8) canvas._dragged = true;
    });
    $("btnJoin").addEventListener("click", join);

    canvas.addEventListener("pointerup", (e) => {
      if (!player || !world3d) return;
      if (canvas._dragged) { canvas._dragged = false; return; }
      const pick = world3d.hitPick(e.clientX, e.clientY);
      if (pick && !placing) {
        openPie(pick, e.clientX, e.clientY);
        return;
      }
      const rect = canvas.getBoundingClientRect();
      const world = screenToWorld(e.clientX - rect.left, e.clientY - rect.top);
      if (placing) {
        if (player.zone !== "hood" && !blockedRoom(world.x, world.y)) placeItem(placing, world.x, world.y);
        return;
      }
      target = world;
      const ripple = $("walkRipple");
      ripple.hidden = false;
      ripple.style.left = (e.clientX - rect.left) + "px";
      ripple.style.top = (e.clientY - rect.top) + "px";
      ripple.style.animation = "none";
      void ripple.offsetWidth;
      ripple.style.animation = "";
    });

    $("btnEnter").addEventListener("click", () => {
      if (nearArve()) { openSheet("bankSheet"); return; }
      const door = nearestDoor();
      if (door) enterHouse(door.id);
    });
    $("btnExit").addEventListener("click", exitHouse);
    $("btnChat").addEventListener("click", () => { renderChat(); openSheet("chatSheet"); $("chatInput").focus(); });
    $("btnReact").addEventListener("click", () => openSheet("reactSheet"));
    $("btnDecor").addEventListener("click", () => { renderCatalog(); openSheet("decorSheet"); });
    $("btnBank").addEventListener("click", () => {
      if (player.zone !== "bank") {
        toast("Gå inn i SimBanken for å snakke med Arve");
        return;
      }
      openSheet("bankSheet");
    });
    $("btnMenu").addEventListener("click", () => openSheet("menuSheet"));
    $("btnCancelPlace").addEventListener("click", () => { placing = null; $("placePill").hidden = true; });
    $("btnLeave").addEventListener("click", leave);
    $("btnTogglePad").addEventListener("click", () => {
      showPad = !showPad;
      $("dpad").hidden = !showPad;
      $("btnTogglePad").textContent = showPad ? "Skjul tommelkontroll" : "Vis tommelkontroll";
    });

    document.querySelectorAll("[data-close]").forEach((btn) => {
      btn.addEventListener("click", () => { $(btn.getAttribute("data-close")).hidden = true; });
    });

    $("chatForm").addEventListener("submit", (e) => {
      e.preventDefault();
      sendChat($("chatInput").value);
      $("chatInput").value = "";
    });

    $("emojiGrid").innerHTML = EMOJIS.map((emo) => '<button type="button" data-emo="' + emo + '">' + emo + "</button>").join("");
    $("emojiGrid").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-emo]");
      if (btn) sendEmoji(btn.getAttribute("data-emo"));
    });

    $("catalog").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-kind]");
      if (!btn || btn.disabled || !player || player.zone === "hood") return;
      placing = btn.getAttribute("data-kind");
      $("placeText").textContent = "Trykk i rommet for å plassere";
      $("placePill").hidden = false;
      $("decorSheet").hidden = true;
    });

    $("btnBalance").addEventListener("click", () => {
      $("arveLine").textContent = "Du har " + formatSK(player.money) + " på kontoen.";
      toast("Saldo: " + formatSK(player.money));
    });
    $("btnBonus").addEventListener("click", () => {
      if (player.lastBonus === todayStamp()) {
        $("arveLine").textContent = "Du har allerede hentet dagens lommepenger.";
        toast("Bonusen er allerede hentet i dag");
        return;
      }
      player.money += 80;
      player.lastBonus = todayStamp();
      updateHud();
      persist();
      $("arveLine").textContent = "Her er 80 SK i lommepenger. Bruk dem pent!";
      toast("Du fikk 80 SK i daglig bonus");
    });
    $("btnLoan").addEventListener("click", () => {
      if (player.loan > 0) {
        toast("Du har allerede et mini-lån");
        return;
      }
      player.money += 150;
      player.loan = 165;
      updateHud();
      persist();
      $("arveLine").textContent = "Mini-lån på 150 SK. Du betaler 165 SK tilbake.";
      toast("Mini-lån utbetalt");
    });
    $("btnRepay").addEventListener("click", () => {
      if (player.loan <= 0) { toast("Ingen lån å betale"); return; }
      if (player.money < player.loan) { toast("Ikke nok SimKroner"); return; }
      player.money -= player.loan;
      player.loan = 0;
      updateHud();
      persist();
      $("arveLine").textContent = "Takk! Lånet er gjort opp.";
    });
    document.querySelector(".xfer").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-amt]");
      if (!btn || !player) return;
      const amount = Number(btn.getAttribute("data-amt"));
      const toSlot = $("xferTo").value;
      if (player.money < amount) { toast("Ikke nok SimKroner"); return; }
      const online = presence.find((p) => p.slot === toSlot);
      if (!online) { toast("Den spilleren er ikke pålogga nå"); return; }
      player.money -= amount;
      const tx = { txId: player.id + "-" + Date.now(), from: player.slot, fromName: player.name, toSlot: toSlot, amount: amount };
      FamilieNet.send("transfer", tx);
      updateHud();
      persist();
      toast("Sendte " + formatSK(amount));
      $("arveLine").textContent = "Overføringen er sendt. Koselig å dele!";
    });

    $("dpad").querySelectorAll("button").forEach((btn) => {
      const dir = btn.getAttribute("data-dir");
      const set = (v) => { pad[dir] = v; };
      btn.addEventListener("pointerdown", (e) => { e.preventDefault(); set(true); });
      btn.addEventListener("pointerup", () => set(false));
      btn.addEventListener("pointerleave", () => set(false));
      btn.addEventListener("pointercancel", () => set(false));
    });

    window.addEventListener("keydown", (e) => { keys[e.key] = true; });
    window.addEventListener("keyup", (e) => { keys[e.key] = false; });
    window.addEventListener("resize", resize);
    window.addEventListener("beforeunload", persist);

    FamilieNet.on("status", (s) => setLive(s.connected, s.text, presence.length || 1));
    FamilieNet.on("presence", (list) => {
      presence = list || [];
      presence.forEach((p) => {
        applyRemoteMove(p);
        if (world3d && player && p.id !== player.id && !world3d.people.has(p.id)) {
          world3d.spawnPerson({ id: p.id, model: modelFor(p.slot, p.style), tint: p.color, x: p.x, y: p.y, zone: p.zone });
        }
      });
      Object.keys(remotes).forEach((id) => {
        if (player && id === player.id) { delete remotes[id]; return; }
        if (!presence.some((p) => p.id === id)) delete remotes[id];
      });
      setLive(FamilieNet.isConnected(), null, Math.max(presence.length, player ? 1 : 0));
      renderOnline();
      if (!player) renderLobby();
      else fillTransferTargets();
    });
    FamilieNet.on("event", handleNetEvent);
  }

  function openPie(pick, x, y) {
    const menu = $("pieMenu");
    if (!menu) return;
    let actions = [];
    if (pick.type === "sofa") actions = [{ id: "relax", label: "Slapp av" }];
    else if (pick.type === "fridge") actions = [{ id: "eat", label: "Spis" }];
    else if (pick.type === "bed") actions = [{ id: "sleep", label: "Sov" }];
    else if (pick.type === "arve") actions = [{ id: "bank", label: "Åpne SimBanken" }];
    else if (pick.type === "door") actions = [{ id: "enter", label: "Gå inn", house: pick.house }];
    else if (pick.type === "sim" && pick.id !== player.id) {
      actions = [
        { id: "chat", label: "Prat" },
        { id: "hug", label: "Klem" },
        { id: "joke", label: "Fortell vits" },
        { id: "pay", label: "Send SimKroner" }
      ];
    }
    if (!actions.length) return;
    menu.hidden = false;
    menu.style.left = Math.max(12, Math.min(window.innerWidth - 180, x - 70)) + "px";
    menu.style.top = Math.max(70, y - 40) + "px";
    menu.innerHTML = actions.map((a) => '<button type="button" data-pie="' + a.id + '" data-house="' + (a.house || "") + '">' + a.label + "</button>").join("");
  }

  function runPie(id, house) {
    $("pieMenu").hidden = true;
    if (id === "relax") { needs.fun = Math.min(100, needs.fun + 22); needs.energy = Math.min(100, needs.energy + 8); addBubble(player.id, "😌", player.x, player.y); }
    if (id === "eat") { needs.hunger = Math.min(100, needs.hunger + 28); addBubble(player.id, "🍎", player.x, player.y); }
    if (id === "sleep") { needs.energy = Math.min(100, needs.energy + 34); addBubble(player.id, "💤", player.x, player.y); }
    if (id === "bank") openSheet("bankSheet");
    if (id === "enter" && house) enterHouse(house);
    if (id === "chat") { openSheet("chatSheet"); needs.social = Math.min(100, needs.social + 12); }
    if (id === "hug") { needs.social = Math.min(100, needs.social + 16); sendChat("🤗"); }
    if (id === "joke") { needs.fun = Math.min(100, needs.fun + 14); sendChat("Haha!"); }
    if (id === "pay") openSheet("bankSheet");
    persist();
  }

  async function refreshPreview() {
    const canvasPrev = $("preview");
    if (!canvasPrev || previewBusy) return;
    previewBusy = true;
    try {
      if (canvasPrev._stopPreview) canvasPrev._stopPreview();
      await renderPreview(canvasPrev, { model: modelFor(selectedSlot, selectedStyle), tint: selectedColor });
    } catch (err) {
      console.warn("preview", err);
    }
    previewBusy = false;
  }

  function boot() {
    const saved = loadSave();
    if (saved && saved.player) {
      selectedSlot = saved.player.slot || "stine";
      selectedColor = saved.player.color || selectedColor;
      selectedStyle = saved.player.style || "short";
      if (saved.player.slot === "gjest") $("guestName").value = saved.player.name || "";
    }
    renderLobby();
    bind();
    resize();
    refreshPreview();
  }

  window.SimLivFamilie = {
    joinSlot: function (slot) { selectedSlot = slot; return join(); },
    enterHouse: enterHouse,
    exitHouse: exitHouse,
    sendChat: sendChat,
    getPlayer: function () { return player; },
    getHouses: function () { return houses; },
    isLive: function () { return FamilieNet.isConnected(); }
  };

  boot();
})();
