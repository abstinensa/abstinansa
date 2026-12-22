(function () {
  "use strict";

  var STORAGE_KEY = "abstinensa-foppi-v1";
  var canvas = document.getElementById("pitch");
  var ctx = canvas.getContext("2d");
  var stage = document.getElementById("stage");
  var overlay = document.getElementById("overlay");
  var bannerEl = document.getElementById("banner");
  var hintEl = document.getElementById("hint");
  var muteBtn = document.getElementById("muteBtn");
  var scoreValue = document.getElementById("scoreValue");
  var progressValue = document.getElementById("progressValue");
  var bestValue = document.getElementById("bestValue");
  var scoreLabel = document.getElementById("scoreLabel");
  var progressLabel = document.getElementById("progressLabel");
  var overlayTitle = document.getElementById("overlayTitle");
  var overlayLead = document.getElementById("overlayLead");
  var overlayBest = document.getElementById("overlayBest");
  var rankBadge = document.getElementById("rankBadge");
  var powerWrap = document.getElementById("powerWrap");
  var powerLabel = document.getElementById("powerLabel");
  var powerMeter = document.getElementById("powerMeter");
  var powerPips = powerMeter.querySelectorAll("i");

  var W = 390;
  var H = 640;
  var dpr = 1;
  var lastTs = 0;
  var running = true;

  var store = loadStore();
  var audio = { ctx: null, muted: !!store.muted, unlocked: false };

  var state = {
    phase: "menu",
    mode: "five",
    goals: 0,
    kicks: 0,
    streak: 0,
    charge: 0,
    superReady: false,
    lastResult: "",
    lastComment: "",
    rank: "Gateløve",
    overlay: true,
    shake: 0,
    slowmo: 1,
    wind: 0,
    bonus: null,
    bannerTimer: 0,
    resultTimer: 0,
    celebrate: 0,
    emotion: "ready",
    keeperMood: "idle"
  };

  var layout = {};
  var ball = {};
  var keeper = {};
  var yamal = { pose: "idle", t: 0, kick: 0 };
  var net = [];
  var particles = [];
  var trail = [];
  var crowd = [];
  var aim = { active: false, x0: 0, y0: 0, x1: 0, y1: 0, pointerId: null };
  var test = { keeper: null };

  var RANKS = [
    { min: 0, name: "Gateløve" },
    { min: 3, name: "Talent" },
    { min: 6, name: "Stjerneskudd" },
    { min: 10, name: "Foppi-legende" }
  ];

  function loadStore() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { bestFive: 0, bestStreak: 0, muted: false, rankGoals: 0 };
      var data = JSON.parse(raw);
      return {
        bestFive: data.bestFive | 0,
        bestStreak: data.bestStreak | 0,
        muted: !!data.muted,
        rankGoals: data.rankGoals | 0
      };
    } catch (e) {
      return { bestFive: 0, bestStreak: 0, muted: false, rankGoals: 0 };
    }
  }

  function saveStore() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch (e) {}
  }

  function rankFor(n) {
    var r = RANKS[0].name;
    for (var i = 0; i < RANKS.length; i++) if (n >= RANKS[i].min) r = RANKS[i].name;
    return r;
  }

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function pick(arr) { return arr[(Math.random() * arr.length) | 0]; }

  function unlockAudio() {
    if (audio.unlocked) return;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    audio.ctx = audio.ctx || new AC();
    if (audio.ctx.state === "suspended") audio.ctx.resume();
    audio.unlocked = true;
  }

  function tone(freq, dur, type, gain, slide) {
    if (audio.muted || !audio.ctx) return;
    var t0 = audio.ctx.currentTime;
    var o = audio.ctx.createOscillator();
    var g = audio.ctx.createGain();
    o.type = type || "sine";
    o.frequency.setValueAtTime(freq, t0);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, slide), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain || 0.08, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g);
    g.connect(audio.ctx.destination);
    o.start(t0);
    o.stop(t0 + dur + 0.02);
  }

  function noiseBurst(dur, gain) {
    if (audio.muted || !audio.ctx) return;
    var n = audio.ctx.createBuffer(1, audio.ctx.sampleRate * dur, audio.ctx.sampleRate);
    var d = n.getChannelData(0);
    for (var i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    var src = audio.ctx.createBufferSource();
    var g = audio.ctx.createGain();
    var f = audio.ctx.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.value = 900;
    src.buffer = n;
    g.gain.value = gain || 0.05;
    src.connect(f);
    f.connect(g);
    g.connect(audio.ctx.destination);
    src.start();
  }

  var sfx = {
    kick: function () { tone(140, 0.12, "triangle", 0.1, 70); noiseBurst(0.08, 0.04); },
    whoosh: function () { tone(420, 0.18, "sawtooth", 0.03, 180); },
    net: function () { noiseBurst(0.16, 0.07); tone(220, 0.2, "sine", 0.05, 90); },
    save: function () { tone(180, 0.16, "square", 0.05, 90); noiseBurst(0.1, 0.05); },
    miss: function () { tone(160, 0.22, "sine", 0.05, 80); },
    cheer: function () { noiseBurst(0.45, 0.06); tone(520, 0.25, "triangle", 0.05, 780); tone(660, 0.3, "sine", 0.04); },
    super: function () { tone(320, 0.2, "sawtooth", 0.05, 880); tone(640, 0.28, "triangle", 0.05, 1200); },
    ui: function () { tone(520, 0.08, "sine", 0.04); }
  };

  function resize() {
    var rect = stage.getBoundingClientRect();
    W = Math.max(280, Math.floor(rect.width));
    H = Math.max(320, Math.floor(rect.height));
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(W * dpr);
    canvas.height = Math.floor(H * dpr);
    canvas.style.width = W + "px";
    canvas.style.height = H + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    computeLayout();
    buildNet();
    buildCrowd();
    resetBall();
    resetKeeper();
  }

  function computeLayout() {
    var goalW = W * 0.78;
    var goalH = H * 0.22;
    layout.goal = {
      x: (W - goalW) / 2,
      y: H * 0.11,
      w: goalW,
      h: goalH
    };
    layout.spot = { x: W * 0.5, y: H * 0.78 };
    layout.yamal = { x: W * 0.38, y: H * 0.8 };
    layout.ground = H * 0.9;
  }

  function buildNet() {
    net = [];
    var g = layout.goal;
    var cols = 12;
    var rows = 7;
    for (var r = 0; r <= rows; r++) {
      var row = [];
      for (var c = 0; c <= cols; c++) {
        var x = g.x + (c / cols) * g.w;
        var y = g.y + (r / rows) * g.h;
        row.push({ x: x, y: y, ox: x, oy: y, vx: 0, vy: 0 });
      }
      net.push(row);
    }
  }

  function buildCrowd() {
    crowd = [];
    var n = Math.floor(W / 10);
    for (var i = 0; i < n; i++) {
      crowd.push({
        x: (i + 0.5) * (W / n),
        y: H * 0.075 + (i % 3) * 3,
        h: 8 + (i % 4),
        phase: Math.random() * Math.PI * 2,
        hue: i % 2 ? "#c8102e" : "#1d4ed8"
      });
    }
  }

  function resetBall() {
    ball = {
      x: layout.spot.x,
      y: layout.spot.y,
      z: 0,
      r: Math.max(11, W * 0.032),
      vx: 0,
      vy: 0,
      vz: 0,
      spin: 0,
      rot: 0,
      flying: false,
      curve: 0,
      super: false,
      trailHue: "#f7f3ea"
    };
    trail = [];
  }

  function resetKeeper() {
    var g = layout.goal;
    keeper = {
      x: g.x + g.w / 2,
      y: g.y + g.h * 0.72,
      tx: g.x + g.w / 2,
      ty: g.y + g.h * 0.72,
      dive: 0,
      dir: 0,
      high: false,
      reacting: false,
      delay: 0,
      reach: g.w * 0.18,
      scale: Math.max(1.55, g.h / 78)
    };
  }

  function rippleNet(ix, iy) {
    for (var r = 0; r < net.length; r++) {
      for (var c = 0; c < net[r].length; c++) {
        var n = net[r][c];
        var dx = n.ox - ix;
        var dy = n.oy - iy;
        var d = Math.sqrt(dx * dx + dy * dy) + 8;
        var f = 90 / d;
        n.vx += (dx / d) * f * 0.4 + rand(-1.2, 1.2);
        n.vy += (dy / d) * f * 0.2 + rand(-0.6, 1.8);
      }
    }
  }

  function updateNet(dt) {
    for (var r = 0; r < net.length; r++) {
      for (var c = 0; c < net[r].length; c++) {
        var n = net[r][c];
        n.vx += (n.ox - n.x) * 18 * dt;
        n.vy += (n.oy - n.y) * 18 * dt;
        n.vx *= 0.86;
        n.vy *= 0.86;
        n.x += n.vx;
        n.y += n.vy;
      }
    }
  }

  function burst(x, y, color, n, speed) {
    for (var i = 0; i < n; i++) {
      var a = rand(0, Math.PI * 2);
      var s = rand(speed * 0.3, speed);
      particles.push({
        x: x, y: y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s - rand(20, 80),
        life: rand(0.5, 1.1),
        max: 1.1,
        r: rand(2, 5),
        color: color,
        g: 180
      });
    }
  }

  function fireworks(x, y) {
    var colors = ["#f0c14b", "#c8102e", "#4ea1ff", "#f7f3ea", "#7dffb3"];
    for (var i = 0; i < 5; i++) burst(x + rand(-30, 30), y + rand(-16, 16), pick(colors), 16, 220);
  }

  function updateParticles(dt) {
    for (var i = particles.length - 1; i >= 0; i--) {
      var p = particles[i];
      p.life -= dt;
      p.vy += p.g * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.life <= 0) particles.splice(i, 1);
    }
  }

  function difficulty() {
    if (state.mode === "five") return clamp(state.kicks / 5, 0, 1);
    return clamp(state.streak / 9, 0, 1);
  }

  function showBanner(text, kind) {
    bannerEl.hidden = false;
    bannerEl.textContent = text;
    bannerEl.className = "banner " + (kind || "");
    state.bannerTimer = 1.35;
    state.lastComment = text;
  }

  function hideBanner() {
    bannerEl.hidden = true;
  }

  function updateHud() {
    var five = state.mode === "five";
    scoreLabel.textContent = five ? "Mål" : "Serie";
    progressLabel.textContent = five ? "Skudd" : "Nivå";
    scoreValue.textContent = String(five ? state.goals : state.streak);
    progressValue.textContent = five ? state.kicks + "/5" : String(1 + Math.floor(state.streak / 3));
    bestValue.textContent = String(five ? store.bestFive : store.bestStreak);
    state.rank = rankFor(store.rankGoals);
    rankBadge.textContent = state.rank;
    powerMeter.setAttribute("aria-valuenow", String(state.charge));
    for (var i = 0; i < powerPips.length; i++) {
      powerPips[i].className = i < state.charge ? "on" : "";
    }
    powerWrap.classList.toggle("ready", state.superReady);
    powerLabel.textContent = state.superReady ? "GULL-FINTE KLAR!" : (state.charge ? state.charge + "/3 mål" : "Lad opp med mål!");
    overlayBest.textContent = "Rekord 5 skudd: " + store.bestFive + "  ·  Serie: " + store.bestStreak + "  ·  " + state.rank;
  }

  function setModeButtons() {
    var buttons = document.querySelectorAll(".mode");
    for (var i = 0; i < buttons.length; i++) {
      var on = buttons[i].getAttribute("data-mode") === state.mode;
      buttons[i].classList.toggle("is-on", on);
      buttons[i].setAttribute("aria-selected", on ? "true" : "false");
    }
  }

  function showOverlay(kind) {
    overlay.hidden = false;
    state.overlay = true;
    if (kind === "end") {
      overlayTitle.textContent = state.mode === "five" ? state.goals + " mål!" : "Serie: " + state.streak;
      overlayLead.textContent = state.mode === "five"
        ? (state.goals >= 5 ? "Full pott! Foppi-legende i kveld!" : "Sterkt kjempet! En runde til?")
        : (state.streak >= 6 ? "For en serie! Keeperen svetter!" : "GI ALDRI OPP! Prøv en gang til.");
    } else {
      overlayTitle.textContent = "FOPPI";
      overlayLead.textContent = "Sveip mot mål med fingeren. Jo lenger sveip, jo hardere skudd. Tre mål på rad gir gull-finten!";
    }
    updateHud();
  }

  function hideOverlay() {
    overlay.hidden = true;
    state.overlay = false;
  }

  function startMode(mode) {
    unlockAudio();
    sfx.ui();
    state.mode = mode === "endless" ? "endless" : "five";
    state.phase = "aim";
    state.goals = 0;
    state.kicks = 0;
    state.streak = 0;
    state.charge = 0;
    state.superReady = false;
    state.lastResult = "";
    state.emotion = "ready";
    state.celebrate = 0;
    state.wind = 0;
    state.bonus = null;
    yamal.pose = "idle";
    hideOverlay();
    hideBanner();
    setModeButtons();
    prepareKick();
    hintEl.textContent = "Sveip fra ballen mot mål — du klarer det!";
    updateHud();
  }

  function prepareKick() {
    resetBall();
    resetKeeper();
    aim.active = false;
    state.phase = "aim";
    state.emotion = "ready";
    yamal.pose = "idle";
    yamal.kick = 0;
    var d = difficulty();
    state.wind = d >= 0.35 ? rand(-1, 1) : 0;
    if (d >= 0.45 && Math.random() < 0.7) {
      var g = layout.goal;
      state.bonus = {
        x: g.x + (Math.random() < 0.5 ? g.w * 0.18 : g.w * 0.82),
        y: g.y + g.h * (Math.random() < 0.5 ? 0.28 : 0.7),
        r: Math.max(12, W * 0.035)
      };
    } else {
      state.bonus = null;
    }
    if (state.superReady) hintEl.textContent = "Gull-finten er klar! Sveip hardt mot krysset!";
    else if (state.wind) hintEl.textContent = state.wind > 0 ? "Vinden blåser mot høyre!" : "Vinden blåser mot venstre!";
    else hintEl.textContent = "Sveip fra ballen mot mål — du klarer det!";
  }

  function shotFromAim() {
    var dx = aim.x1 - aim.x0;
    var dy = aim.y1 - aim.y0;
    var dist = Math.sqrt(dx * dx + dy * dy);
    var minSwipe = Math.max(18, H * 0.035);
    if (dist < minSwipe) return null;
    var power = clamp(dist / (H * 0.28), 0.32, 1);
    var aimX = clamp(dx / (W * 0.5), -1.05, 1.05);
    var up = clamp((-dy) / (H * 0.46), 0, 1.08);
    var aimY = clamp(0.2 + up * 0.74, 0.16, 0.98);
    if (dy > 8) aimY = 0.12;
    var curve = clamp(-0.22 - dx / (W * 1.8), -0.55, 0.18);
    if (state.superReady) {
      curve -= 0.28;
      power = Math.max(power, 0.82);
    }
    return { aimX: aimX, aimY: aimY, power: power, curve: curve, super: state.superReady };
  }

  function previewShot() {
    return shotFromAim();
  }

  function targetPoint(shot) {
    var g = layout.goal;
    return {
      x: g.x + g.w / 2 + shot.aimX * (g.w * 0.48) + state.wind * 10,
      y: g.y + g.h - shot.aimY * g.h
    };
  }

  function takeShot(shot) {
    if (!shot || state.phase !== "aim") return;
    unlockAudio();
    var target = targetPoint(shot);
    ball.flying = true;
    ball.super = !!shot.super;
    ball.curve = shot.curve;
    ball.trailHue = shot.super ? "#f0c14b" : "#f7f3ea";
    var flight = lerp(0.72, 0.42, shot.power);
    ball.tx = target.x;
    ball.ty = target.y;
    ball.sx = ball.x;
    ball.sy = ball.y;
    ball.t = 0;
    ball.dur = flight;
    ball.power = shot.power;
    ball.aimX = shot.aimX;
    ball.aimY = shot.aimY;
    state.phase = "flight";
    yamal.pose = "kick";
    yamal.kick = 0;
    sfx.kick();
    sfx.whoosh();
    if (shot.super) sfx.super();
    planKeeper(shot);
    if (state.superReady) {
      state.superReady = false;
      state.charge = 0;
    }
    updateHud();
  }

  function planKeeper(shot) {
    var g = layout.goal;
    var d = difficulty();
    keeper.reacting = false;
    keeper.delay = lerp(0.38, 0.18, d);
    if (shot.super) keeper.delay += 0.08;
    var readChance = lerp(0.16, 0.68, d);
    var guessX;
    if (test.keeper === "stay") {
      guessX = 0;
    } else if (test.keeper === "left") {
      guessX = -0.9;
    } else if (test.keeper === "right") {
      guessX = 0.9;
    } else if (Math.random() < readChance) {
      guessX = shot.aimX + rand(-0.18, 0.18) * (1.1 - d);
    } else {
      guessX = pick([-0.85, -0.4, 0, 0.4, 0.85]);
    }
    keeper.tx = g.x + g.w / 2 + clamp(guessX, -1.05, 1.05) * (g.w * 0.42);
    keeper.high = shot.aimY > 0.58 && Math.random() < lerp(0.35, 0.75, d);
    keeper.ty = keeper.high ? g.y + g.h * 0.38 : g.y + g.h * 0.74;
    keeper.dir = keeper.tx < g.x + g.w / 2 ? -1 : 1;
    keeper.reach = g.w * lerp(0.13, 0.19, d) * (shot.power > 0.85 ? 0.86 : 1) * (shot.super ? 0.72 : 1);
  }

  function resolveShot() {
    var g = layout.goal;
    var x = ball.x;
    var y = ball.y;
    var inX = x > g.x + 4 && x < g.x + g.w - 4;
    var inY = y > g.y + 2 && y < g.y + g.h + 2;
    var post = Math.abs(x - g.x) < 8 || Math.abs(x - (g.x + g.w)) < 8;
    var bar = Math.abs(y - g.y) < 8 && x > g.x && x < g.x + g.w;
    var dx = x - keeper.x;
    var dy = y - keeper.y;
    var dist = Math.sqrt(dx * dx + dy * dy);
    var saved = inX && inY && dist < keeper.reach + ball.r * 0.4;
    var corner = inX && inY && (x < g.x + g.w * 0.22 || x > g.x + g.w * 0.78) && y < g.y + g.h * 0.38;
    var bonusHit = false;
    if (state.bonus) {
      var bx = x - state.bonus.x;
      var by = y - state.bonus.y;
      bonusHit = Math.sqrt(bx * bx + by * by) < state.bonus.r + 8;
    }

    var result;
    if (saved) result = "save";
    else if (inX && inY) result = "goal";
    else if (bar || post) result = "post";
    else result = "miss";

    state.lastResult = result;
    state.kicks += 1;
    state.resultTimer = result === "goal" && corner ? 1.7 : 1.15;
    state.phase = "result";

    if (result === "goal") {
      state.goals += 1;
      state.streak += 1;
      store.rankGoals += 1;
      if (state.mode === "five" && state.goals > store.bestFive) store.bestFive = state.goals;
      if (state.streak > store.bestStreak) store.bestStreak = state.streak;
      saveStore();
      if (!ball.super) {
        state.charge = Math.min(3, state.charge + 1);
        if (state.charge >= 3) state.superReady = true;
      }
      rippleNet(x, y);
      sfx.net();
      sfx.cheer();
      state.shake = corner || ball.super ? 14 : 8;
      state.emotion = "joy";
      yamal.pose = "celebrate";
      state.celebrate = 1.4;
      burst(x, y, "#f0c14b", 22, 180);
      burst(W * 0.5, H * 0.2, "#c8102e", 12, 140);
      if (corner || ball.super) {
        state.slowmo = 0.38;
        fireworks(x, y);
        showBanner(ball.super ? "YAMAL-FINTE I KRYSSET!" : "RETT I KRYSSET!", "super");
      } else if (bonusHit) {
        showBanner("BONUS I RUTA! SÅ LEKKERT!", "goal");
        burst(state.bonus.x, state.bonus.y, "#7dffb3", 18, 160);
      } else if (state.streak >= 3) {
        showBanner(pick(["BLOD, SVETTE OG TÅRER!", "KEEPEREN TAR DEN... NEI!", "FOR EN FINTE!"]), "goal");
      } else {
        showBanner(pick(["MÅL!", "DER SATT DEN!", "JAAA, YAMAL!"]), "goal");
      }
    } else if (result === "save") {
      state.streak = 0;
      state.charge = 0;
      state.superReady = false;
      sfx.save();
      state.shake = 9;
      state.emotion = "grit";
      yamal.pose = "grit";
      burst(keeper.x, keeper.y, "#9ad0ff", 12, 120);
      showBanner(pick(["REDNING!", "KEEPEREN VAR VÅKEN!", "GI ALDRI OPP!"]), "save");
    } else if (result === "post") {
      state.streak = 0;
      state.charge = 0;
      state.superReady = false;
      sfx.miss();
      state.shake = 7;
      state.emotion = "grit";
      yamal.pose = "grit";
      showBanner(pick(["I STOLPEN!", "SÅ NÆRE!", "NESTE GANG SITTER DEN!"]), "miss");
    } else {
      state.streak = 0;
      state.charge = 0;
      state.superReady = false;
      sfx.miss();
      state.emotion = "grit";
      yamal.pose = "grit";
      showBanner(pick(["UTENFOR!", "NESTE SKUDD!", "DU KLARER DET!"]), "miss");
    }
    updateHud();
  }

  function afterResult() {
    var fiveDone = state.mode === "five" && state.kicks >= 5;
    var endlessDone = state.mode === "endless" && state.lastResult !== "goal";
    if (fiveDone || endlessDone) {
      state.phase = "over";
      showOverlay("end");
      hintEl.textContent = "Velg modus og spill igjen!";
    } else {
      prepareKick();
    }
  }

  function updateFlight(dt) {
    ball.t += dt / ball.dur;
    var t = clamp(ball.t, 0, 1);
    var ease = 1 - Math.pow(1 - t, 2.1);
    var curve = Math.sin(t * Math.PI) * ball.curve * W * 0.16;
    ball.x = lerp(ball.sx, ball.tx, ease) + curve + state.wind * t * 8;
    ball.y = lerp(ball.sy, ball.ty, ease) - Math.sin(t * Math.PI) * H * 0.08 * ball.power;
    ball.z = t;
    ball.rot += (8 + ball.power * 10) * dt;
    ball.r = lerp(Math.max(11, W * 0.032), Math.max(6, W * 0.018), t);
    trail.push({ x: ball.x, y: ball.y, r: ball.r, life: 0.28, super: ball.super });
    if (trail.length > 18) trail.shift();

    if (!keeper.reacting) {
      keeper.delay -= dt;
      if (keeper.delay <= 0) keeper.reacting = true;
    } else {
      keeper.dive = Math.min(1, keeper.dive + dt * 4.2);
      keeper.x = lerp(keeper.x, keeper.tx, 1 - Math.pow(0.001, dt));
      keeper.y = lerp(keeper.y, keeper.ty, 1 - Math.pow(0.002, dt));
    }

    yamal.kick = Math.min(1, yamal.kick + dt * 5);

    if (t >= 1) {
      ball.flying = false;
      resolveShot();
    }
  }

  function update(dt) {
    var real = dt;
    if (state.slowmo < 1) {
      dt *= state.slowmo;
      state.slowmo = Math.min(1, state.slowmo + real * 0.55);
    }
    if (state.shake > 0) state.shake = Math.max(0, state.shake - real * 28);
    if (state.bannerTimer > 0) {
      state.bannerTimer -= real;
      if (state.bannerTimer <= 0) hideBanner();
    }
    if (state.celebrate > 0) state.celebrate -= real;
    yamal.t += real;
    updateNet(real);
    updateParticles(real);
    for (var i = trail.length - 1; i >= 0; i--) {
      trail[i].life -= real;
      if (trail[i].life <= 0) trail.splice(i, 1);
    }

    if (state.phase === "flight") updateFlight(dt);
    if (state.phase === "result") {
      state.resultTimer -= real;
      if (state.resultTimer <= 0) afterResult();
    }
    if (state.phase === "aim" || state.phase === "menu") {
      keeper.x = lerp(keeper.x, layout.goal.x + layout.goal.w / 2 + Math.sin(yamal.t * 1.6) * 10, 0.08);
      keeper.dive = lerp(keeper.dive, 0, 0.12);
    }
  }

  function drawSky(t) {
    var sky = ctx.createLinearGradient(0, 0, 0, H * 0.28);
    sky.addColorStop(0, "#070b18");
    sky.addColorStop(1, "#152044");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H * 0.3);

    ctx.save();
    ctx.globalAlpha = 0.22;
    for (var i = 0; i < 4; i++) {
      var lx = W * (0.18 + i * 0.22);
      var beam = ctx.createLinearGradient(lx, 0, lx + Math.sin(t * 0.4 + i) * 30, H * 0.55);
      beam.addColorStop(0, "rgba(255, 236, 180, 0.9)");
      beam.addColorStop(1, "rgba(255, 236, 180, 0)");
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(lx - 8, 0);
      ctx.lineTo(lx + 8, 0);
      ctx.lineTo(lx + 70 + Math.sin(t + i) * 18, H * 0.62);
      ctx.lineTo(lx - 70 + Math.sin(t + i) * 18, H * 0.62);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    ctx.fillStyle = "#0c1224";
    ctx.fillRect(0, H * 0.055, W, H * 0.07);
    for (var c = 0; c < crowd.length; c++) {
      var p = crowd[c];
      var bob = Math.sin(t * 6 + p.phase) * (state.celebrate > 0 ? 3.2 : 1.2);
      ctx.fillStyle = p.hue;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y + bob, 3.2, p.h * 0.45, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#f1d2b0";
      ctx.beginPath();
      ctx.arc(p.x, p.y - 5 + bob, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawPitch() {
    var top = H * 0.28;
    for (var i = 0; i < 10; i++) {
      var y0 = lerp(top, H, i / 10);
      var y1 = lerp(top, H, (i + 1) / 10);
      ctx.fillStyle = i % 2 ? "#1f8a3c" : "#187433";
      ctx.beginPath();
      ctx.moveTo(lerp(W * 0.18, 0, i / 10), y0);
      ctx.lineTo(lerp(W * 0.82, W, i / 10), y0);
      ctx.lineTo(lerp(W * 0.82, W, (i + 1) / 10), y1);
      ctx.lineTo(lerp(W * 0.18, 0, (i + 1) / 10), y1);
      ctx.closePath();
      ctx.fill();
    }
    ctx.strokeStyle = "rgba(247,243,234,0.55)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(W * 0.18, top);
    ctx.lineTo(0, H);
    ctx.moveTo(W * 0.82, top);
    ctx.lineTo(W, H);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(layout.spot.x, layout.spot.y + 10, W * 0.16, Math.PI * 1.05, Math.PI * 1.95);
    ctx.stroke();
    ctx.fillStyle = "#f7f3ea";
    ctx.beginPath();
    ctx.arc(layout.spot.x, layout.spot.y, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawGoal() {
    var g = layout.goal;
    ctx.fillStyle = "rgba(8, 16, 28, 0.35)";
    ctx.fillRect(g.x, g.y, g.w, g.h);

    ctx.strokeStyle = "rgba(230, 236, 245, 0.55)";
    ctx.lineWidth = 1;
    for (var r = 0; r < net.length; r++) {
      ctx.beginPath();
      for (var c = 0; c < net[r].length; c++) {
        var n = net[r][c];
        if (c === 0) ctx.moveTo(n.x, n.y);
        else ctx.lineTo(n.x, n.y);
      }
      ctx.stroke();
    }
    for (var c2 = 0; c2 < net[0].length; c2++) {
      ctx.beginPath();
      for (var r2 = 0; r2 < net.length; r2++) {
        var n2 = net[r2][c2];
        if (r2 === 0) ctx.moveTo(n2.x, n2.y);
        else ctx.lineTo(n2.x, n2.y);
      }
      ctx.stroke();
    }

    ctx.strokeStyle = "#f7f3ea";
    ctx.lineWidth = 5;
    ctx.lineJoin = "round";
    ctx.strokeRect(g.x, g.y, g.w, g.h);
    ctx.fillStyle = "#f7f3ea";
    ctx.fillRect(g.x - 4, g.y + g.h - 3, g.w + 8, 5);

    if (state.bonus && state.phase === "aim") {
      ctx.save();
      ctx.strokeStyle = "#7dffb3";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(state.bonus.x, state.bonus.y, state.bonus.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = "rgba(125,255,179,0.4)";
      ctx.beginPath();
      ctx.arc(state.bonus.x, state.bonus.y, state.bonus.r + 5 + Math.sin(yamal.t * 6) * 2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawKeeper() {
    var x = keeper.x;
    var y = keeper.y;
    var dive = keeper.dive;
    var s = keeper.scale || 1.6;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.rotate(dive * keeper.dir * 0.9);
    ctx.fillStyle = "rgba(0,0,0,0.25)";
    ctx.beginPath();
    ctx.ellipse(0, 22, 16, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#1f2937";
    ctx.fillRect(-7, 8, 5, 14);
    ctx.fillRect(2, 8, 5, 14);
    ctx.fillStyle = "#f59e0b";
    ctx.fillRect(-11, -8, 22, 18);
    ctx.fillStyle = "#111827";
    ctx.fillRect(-11, -2, 22, 3);
    ctx.fillStyle = "#f1d2b0";
    ctx.beginPath();
    ctx.arc(0, -16, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#1f130c";
    ctx.beginPath();
    ctx.arc(0, -19, 8, Math.PI, 0);
    ctx.fill();

    ctx.strokeStyle = "#f1d2b0";
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-10, -4);
    ctx.lineTo(-18 - dive * 16, -10 - dive * (keeper.high ? 16 : 2));
    ctx.moveTo(10, -4);
    ctx.lineTo(18 + dive * 16, -10 - dive * (keeper.high ? 16 : 2));
    ctx.stroke();
    ctx.fillStyle = "#f7f3ea";
    ctx.beginPath();
    ctx.arc(-18 - dive * 16, -10 - dive * (keeper.high ? 16 : 2), 4, 0, Math.PI * 2);
    ctx.arc(18 + dive * 16, -10 - dive * (keeper.high ? 16 : 2), 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawYamal() {
    var x = layout.yamal.x;
    var y = layout.yamal.y;
    var pose = yamal.pose;
    var kick = yamal.kick;
    var s = Math.max(1.25, W / 300);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    if (pose === "celebrate") ctx.translate(0, -Math.abs(Math.sin(yamal.t * 10)) * 10);
    ctx.fillStyle = "rgba(0,0,0,0.28)";
    ctx.beginPath();
    ctx.ellipse(6, 28, 18, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#1d4ed8";
    ctx.fillRect(-8, 10, 7, 18);
    ctx.fillRect(3, 10, 7, 18);
    ctx.fillStyle = "#f7f3ea";
    ctx.fillRect(-8, 24, 7, 4);
    ctx.fillRect(3, 24, 7, 4);

    ctx.save();
    ctx.beginPath();
    ctx.rect(-14, -16, 28, 28);
    ctx.clip();
    for (var i = 0; i < 6; i++) {
      ctx.fillStyle = i % 2 ? "#c8102e" : "#1d4ed8";
      ctx.fillRect(-14 + i * 5, -16, 5, 28);
    }
    ctx.restore();
    ctx.fillStyle = "#f0c14b";
    ctx.font = "bold 11px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("19", 0, 2);

    ctx.fillStyle = "#c68642";
    ctx.beginPath();
    ctx.arc(0, -24, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#1a120c";
    ctx.beginPath();
    ctx.arc(-5, -28, 5, 0, Math.PI * 2);
    ctx.arc(0, -31, 6, 0, Math.PI * 2);
    ctx.arc(6, -28, 5, 0, Math.PI * 2);
    ctx.arc(-2, -26, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#1a120c";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(7, -26);
    ctx.quadraticCurveTo(12, -20, 8, -16);
    ctx.stroke();

    ctx.fillStyle = "#f3d2b3";
    ctx.fillRect(8, -20, 5, 3);

    ctx.strokeStyle = "#c68642";
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.beginPath();
    if (pose === "celebrate") {
      ctx.moveTo(-12, -10);
      ctx.lineTo(-22, -26);
      ctx.moveTo(12, -10);
      ctx.lineTo(22, -26);
    } else if (pose === "grit") {
      ctx.moveTo(-12, -8);
      ctx.lineTo(-16, 4);
      ctx.moveTo(12, -8);
      ctx.lineTo(16, 4);
    } else {
      ctx.moveTo(-12, -8);
      ctx.lineTo(-18, 4);
      ctx.moveTo(12, -8);
      ctx.lineTo(16 + kick * 4, 6);
    }
    ctx.stroke();

    if (pose === "kick") {
      ctx.strokeStyle = "#c68642";
      ctx.beginPath();
      ctx.moveTo(-4, 26);
      ctx.lineTo(-10 - kick * 16, 18 - kick * 8);
      ctx.stroke();
    }

    if (pose === "celebrate") {
      ctx.fillStyle = "rgba(120, 190, 255, 0.9)";
      ctx.beginPath();
      ctx.ellipse(-4, -20, 1.4, 2.4, 0, 0, Math.PI * 2);
      ctx.ellipse(4, -20, 1.4, 2.4, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    if (pose === "idle" || pose === "grit" || state.phase === "flight") {
      var sweatY = -18 + Math.sin(yamal.t * 5) * 2;
      ctx.fillStyle = "rgba(170, 220, 255, 0.85)";
      ctx.beginPath();
      ctx.ellipse(10, sweatY, 1.6, 2.6, 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawBall() {
    for (var i = 0; i < trail.length; i++) {
      var tr = trail[i];
      ctx.globalAlpha = clamp(tr.life / 0.28, 0, 1) * 0.55;
      ctx.fillStyle = tr.super ? "#f0c14b" : "#f7f3ea";
      ctx.beginPath();
      ctx.arc(tr.x, tr.y, tr.r * 0.7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = "rgba(0,0,0,0.28)";
    ctx.beginPath();
    ctx.ellipse(ball.x, ball.y + ball.r * 0.85, ball.r * 0.9, ball.r * 0.28, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(ball.x, ball.y);
    ctx.rotate(ball.rot);
    ctx.fillStyle = ball.super ? "#ffe08a" : "#f7f3ea";
    ctx.beginPath();
    ctx.arc(0, 0, ball.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#1a1a1a";
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = "#1a1a1a";
    ctx.beginPath();
    ctx.moveTo(0, -ball.r * 0.45);
    ctx.lineTo(ball.r * 0.38, -ball.r * 0.12);
    ctx.lineTo(ball.r * 0.24, ball.r * 0.34);
    ctx.lineTo(-ball.r * 0.24, ball.r * 0.34);
    ctx.lineTo(-ball.r * 0.38, -ball.r * 0.12);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawAim() {
    if (!aim.active || state.phase !== "aim") return;
    var shot = previewShot();
    ctx.save();
    ctx.strokeStyle = "rgba(247,243,234,0.85)";
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(aim.x0, aim.y0);
    ctx.lineTo(aim.x1, aim.y1);
    ctx.stroke();
    ctx.setLineDash([]);
    if (shot) {
      var target = targetPoint(shot);
      var g = layout.goal;
      ctx.strokeStyle = shot.super ? "#f0c14b" : "#7dffb3";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(ball.x, ball.y);
      ctx.quadraticCurveTo((ball.x + target.x) / 2 + shot.curve * 40, (ball.y + target.y) / 2 - 30, target.x, target.y);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(target.x, target.y, 10 + shot.power * 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "rgba(240,193,75,0.9)";
      ctx.fillRect(16, H - 18, (W - 32) * shot.power, 8);
      ctx.strokeStyle = "rgba(247,243,234,0.4)";
      ctx.strokeRect(16, H - 18, W - 32, 8);
      if (target.x < g.x || target.x > g.x + g.w || target.y < g.y) {
        ctx.fillStyle = "#ffb4b4";
        ctx.font = "bold 12px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("Sikt mer mot mål", W / 2, g.y + g.h + 18);
      }
    }
    ctx.restore();
  }

  function drawWind() {
    if (!state.wind || state.phase === "menu") return;
    ctx.save();
    ctx.fillStyle = "rgba(247,243,234,0.85)";
    ctx.font = "bold 11px sans-serif";
    ctx.textAlign = "center";
    var label = state.wind > 0 ? "Vind →" : "← Vind";
    ctx.fillText(label, W / 2, layout.goal.y - 8);
    ctx.restore();
  }

  function drawParticles() {
    for (var i = 0; i < particles.length; i++) {
      var p = particles[i];
      ctx.globalAlpha = clamp(p.life / p.max, 0, 1);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x, p.y, p.r, p.r);
    }
    ctx.globalAlpha = 1;
  }

  function draw() {
    ctx.save();
    if (state.shake > 0) {
      ctx.translate(rand(-state.shake, state.shake), rand(-state.shake, state.shake));
    }
    drawSky(yamal.t);
    drawPitch();
    drawGoal();
    drawKeeper();
    drawYamal();
    drawAim();
    drawBall();
    drawWind();
    drawParticles();
    ctx.restore();
  }

  function loop(ts) {
    if (!running) return;
    if (!lastTs) lastTs = ts;
    var dt = Math.min(0.033, (ts - lastTs) / 1000);
    lastTs = ts;
    update(dt);
    draw();
    requestAnimationFrame(loop);
  }

  function canvasPoint(ev) {
    var rect = canvas.getBoundingClientRect();
    return {
      x: (ev.clientX - rect.left) * (W / rect.width),
      y: (ev.clientY - rect.top) * (H / rect.height)
    };
  }

  function onPointerDown(ev) {
    if (state.overlay || state.phase !== "aim") return;
    ev.preventDefault();
    unlockAudio();
    var p = canvasPoint(ev);
    aim.active = true;
    aim.pointerId = ev.pointerId;
    aim.x0 = p.x;
    aim.y0 = p.y;
    aim.x1 = p.x;
    aim.y1 = p.y;
    try { canvas.setPointerCapture(ev.pointerId); } catch (e) {}
  }

  function onPointerMove(ev) {
    if (!aim.active || ev.pointerId !== aim.pointerId) return;
    ev.preventDefault();
    var p = canvasPoint(ev);
    aim.x1 = p.x;
    aim.y1 = p.y;
  }

  function onPointerUp(ev) {
    if (!aim.active || (aim.pointerId != null && ev.pointerId !== aim.pointerId)) return;
    ev.preventDefault();
    var p = canvasPoint(ev);
    aim.x1 = p.x;
    aim.y1 = p.y;
    var shot = shotFromAim();
    aim.active = false;
    aim.pointerId = null;
    if (shot) takeShot(shot);
  }

  function shootProgrammatic(nx, ny, power) {
    var g = layout.goal;
    var shot = {
      aimX: clamp(nx, -1.2, 1.2),
      aimY: clamp(ny, 0.1, 1.15),
      power: clamp(power == null ? 0.9 : power, 0.3, 1),
      curve: -0.28,
      super: state.superReady
    };
    if (state.phase !== "aim") return false;
    takeShot(shot);
    return true;
  }

  canvas.addEventListener("pointerdown", onPointerDown);
  canvas.addEventListener("pointermove", onPointerMove);
  canvas.addEventListener("pointerup", onPointerUp);
  canvas.addEventListener("pointercancel", onPointerUp);
  canvas.addEventListener("touchstart", function (e) { e.preventDefault(); }, { passive: false });
  canvas.addEventListener("touchmove", function (e) { e.preventDefault(); }, { passive: false });

  document.getElementById("startFive").addEventListener("click", function () { startMode("five"); });
  document.getElementById("startEndless").addEventListener("click", function () { startMode("endless"); });
  document.querySelectorAll(".mode").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var mode = btn.getAttribute("data-mode");
      state.mode = mode;
      setModeButtons();
      updateHud();
      if (!state.overlay) startMode(mode);
    });
  });

  muteBtn.addEventListener("click", function () {
    unlockAudio();
    audio.muted = !audio.muted;
    store.muted = audio.muted;
    saveStore();
    muteBtn.setAttribute("aria-pressed", audio.muted ? "true" : "false");
    muteBtn.textContent = audio.muted ? "Lyd av" : "Lyd på";
    muteBtn.setAttribute("aria-label", audio.muted ? "Slå på lyd" : "Slå av lyd");
  });

  window.addEventListener("resize", resize);
  window.addEventListener("orientationchange", function () { setTimeout(resize, 80); });

  if (store.muted) {
    muteBtn.setAttribute("aria-pressed", "true");
    muteBtn.textContent = "Lyd av";
    muteBtn.setAttribute("aria-label", "Slå på lyd");
  }

  window.__foppi = {
    getState: function () {
      return {
        phase: state.phase,
        mode: state.mode,
        goals: state.goals,
        kicks: state.kicks,
        streak: state.streak,
        charge: state.charge,
        superReady: state.superReady,
        lastResult: state.lastResult,
        lastComment: state.lastComment,
        rank: state.rank,
        overlay: state.overlay,
        bestFive: store.bestFive,
        bestStreak: store.bestStreak,
        ballFlying: !!ball.flying
      };
    },
    start: startMode,
    shoot: shootProgrammatic,
    setTest: function (opts) { test.keeper = opts && opts.keeper ? opts.keeper : null; },
    getLayout: function () { return { W: W, H: H, goal: layout.goal, spot: layout.spot }; }
  };

  resize();
  updateHud();
  showOverlay("menu");
  requestAnimationFrame(loop);
})();
