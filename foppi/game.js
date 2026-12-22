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
  var bestLabel = document.getElementById("bestLabel");
  var overlayTitle = document.getElementById("overlayTitle");
  var overlayLead = document.getElementById("overlayLead");
  var overlayBest = document.getElementById("overlayBest");
  var overlayKicker = document.getElementById("overlayKicker");
  var rankBadge = document.getElementById("rankBadge");
  var heroName = document.getElementById("heroName");
  var powerWrap = document.getElementById("powerWrap");
  var powerLabel = document.getElementById("powerLabel");
  var powerMeter = document.getElementById("powerMeter");
  var powerPips = powerMeter.querySelectorAll("i");
  var startPrimary = document.getElementById("startPrimary");
  var startSecondary = document.getElementById("startSecondary");
  var startTertiary = document.getElementById("startTertiary");
  var startQuaternary = document.getElementById("startQuaternary");
  var tvHud = document.getElementById("tvHud");
  var tvScore = document.getElementById("tvScore");
  var tvDots = document.getElementById("tvDots");
  var tvRound = document.getElementById("tvRound");
  var tvComment = document.getElementById("tvComment");
  var tvTension = document.getElementById("tvTension");
  var tvTensionFill = document.getElementById("tvTensionFill");

  var W = 390;
  var H = 640;
  var dpr = 1;
  var lastTs = 0;
  var running = true;
  var lastTapAt = 0;

  var store = loadStore();
  var audio = { ctx: null, muted: !!store.muted, unlocked: false, crowd: null };

  var state = {
    phase: "menu",
    mode: "five",
    family: "shooter",
    role: "shooter",
    goals: 0,
    points: 0,
    kicks: 0,
    streak: 0,
    saves: 0,
    charge: 0,
    superReady: false,
    lastResult: "",
    lastComment: "",
    lastSaveKind: "",
    rank: "Gateløve",
    overlay: true,
    shake: 0,
    slowmo: 1,
    zoom: 1,
    zoomTarget: 1,
    wind: 0,
    bonus: null,
    bannerTimer: 0,
    resultTimer: 0,
    celebrate: 0,
    emotion: "ready",
    tellTimer: 0,
    flashTimer: 0,
    runup: 0,
    diveHint: null,
    whistleDone: false
  };

  var shootout = {
    round: 1,
    sudden: false,
    you: 0,
    them: 0,
    yourKicks: 0,
    theirKicks: 0,
    turn: "you",
    yourMarks: [],
    theirMarks: []
  };

  var layout = {};
  var ball = {};
  var keeper = {};
  var yamal = { pose: "idle", t: 0, kick: 0 };
  var rival = { pose: "idle", t: 0, kick: 0, lean: 0, plant: 0, look: 0 };
  var pendingShot = null;
  var net = [];
  var particles = [];
  var trail = [];
  var crowd = [];
  var sparks = [];
  var aim = { active: false, x0: 0, y0: 0, x1: 0, y1: 0, pointerId: null, pts: [] };
  var diveAim = { active: false, x0: 0, y0: 0, x1: 0, y1: 0, pointerId: null };
  var test = { keeper: null, shot: null, freezeTell: false };
  var ledOffset = 0;

  var RANKS = [
    { min: 0, name: "Gateløve" },
    { min: 3, name: "Talent" },
    { min: 6, name: "Stjerneskudd" },
    { min: 10, name: "Foppi-legende" },
    { min: 16, name: "Keeperhelt" }
  ];

  function loadStore() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return { bestFive: 0, bestStreak: 0, bestKeeper: 0, bestShootout: 0, muted: false, rankGoals: 0 };
      }
      var data = JSON.parse(raw);
      return {
        bestFive: data.bestFive | 0,
        bestStreak: data.bestStreak | 0,
        bestKeeper: data.bestKeeper | 0,
        bestShootout: data.bestShootout | 0,
        muted: !!data.muted,
        rankGoals: data.rankGoals | 0
      };
    } catch (e) {
      return { bestFive: 0, bestStreak: 0, bestKeeper: 0, bestShootout: 0, muted: false, rankGoals: 0 };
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
  function sign(v) { return v < 0 ? -1 : 1; }

  function unlockAudio() {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    audio.ctx = audio.ctx || new AC();
    if (audio.ctx.state === "suspended") audio.ctx.resume();
    audio.unlocked = true;
    startCrowdBed();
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

  function noiseBurst(dur, gain, freq, type) {
    if (audio.muted || !audio.ctx) return;
    var n = audio.ctx.createBuffer(1, Math.max(1, audio.ctx.sampleRate * dur), audio.ctx.sampleRate);
    var d = n.getChannelData(0);
    for (var i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    var src = audio.ctx.createBufferSource();
    var g = audio.ctx.createGain();
    var f = audio.ctx.createBiquadFilter();
    f.type = type || "bandpass";
    f.frequency.value = freq || 900;
    src.buffer = n;
    g.gain.value = gain || 0.05;
    src.connect(f);
    f.connect(g);
    g.connect(audio.ctx.destination);
    src.start();
  }

  function startCrowdBed() {
    if (!audio.ctx || audio.crowd || audio.muted) return;
    var dur = 2;
    var n = audio.ctx.createBuffer(1, audio.ctx.sampleRate * dur, audio.ctx.sampleRate);
    var d = n.getChannelData(0);
    for (var i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * 0.35;
    var src = audio.ctx.createBufferSource();
    var f = audio.ctx.createBiquadFilter();
    var g = audio.ctx.createGain();
    src.buffer = n;
    src.loop = true;
    f.type = "lowpass";
    f.frequency.value = 480;
    g.gain.value = 0.018;
    src.connect(f);
    f.connect(g);
    g.connect(audio.ctx.destination);
    src.start();
    audio.crowd = { src: src, gain: g };
  }

  function setCrowdLevel(v) {
    if (audio.crowd && audio.crowd.gain) audio.crowd.gain.gain.value = audio.muted ? 0 : v;
  }

  var sfx = {
    whistle: function () {
      tone(1860, 0.18, "square", 0.045, 1740);
      tone(2100, 0.12, "sine", 0.03, 1900);
    },
    kick: function () {
      tone(90, 0.14, "triangle", 0.14, 48);
      noiseBurst(0.07, 0.07, 700);
    },
    whoosh: function () { tone(380, 0.2, "sawtooth", 0.03, 140); },
    net: function () {
      noiseBurst(0.2, 0.08, 1200, "highpass");
      tone(240, 0.18, "sine", 0.04, 90);
    },
    post: function () {
      tone(920, 0.22, "square", 0.05, 420);
      tone(1480, 0.18, "triangle", 0.04, 760);
      noiseBurst(0.08, 0.04, 2400);
    },
    save: function () { tone(180, 0.16, "square", 0.05, 90); noiseBurst(0.1, 0.05, 700); },
    glove: function () { noiseBurst(0.09, 0.09, 1400); tone(260, 0.1, "triangle", 0.06, 120); },
    fingertip: function () { tone(880, 0.12, "sine", 0.05, 420); noiseBurst(0.12, 0.05, 1800); },
    dive: function () { tone(240, 0.16, "sawtooth", 0.035, 90); noiseBurst(0.1, 0.03, 500); },
    tell: function () { tone(640, 0.07, "sine", 0.03); },
    miss: function () { tone(160, 0.22, "sine", 0.05, 80); },
    cheer: function () {
      noiseBurst(0.7, 0.09, 600);
      tone(520, 0.28, "triangle", 0.05, 780);
      tone(660, 0.34, "sine", 0.045);
      setCrowdLevel(0.05);
    },
    roar: function () {
      noiseBurst(1.05, 0.12, 500);
      tone(180, 0.5, "sawtooth", 0.04, 90);
      tone(420, 0.4, "triangle", 0.05, 700);
      setCrowdLevel(0.07);
    },
    super: function () { tone(320, 0.2, "sawtooth", 0.05, 880); tone(640, 0.28, "triangle", 0.05, 1200); },
    ui: function () { tone(520, 0.08, "sine", 0.04); }
  };

  function resize() {
    var rect = stage.getBoundingClientRect();
    W = Math.max(280, Math.floor(rect.width));
    H = Math.max(280, Math.floor(rect.height));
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
    var goalW = W * 0.8;
    var goalH = H * 0.23;
    layout.goal = {
      x: (W - goalW) / 2,
      y: H * 0.145,
      w: goalW,
      h: goalH
    };
    layout.spot = { x: W * 0.5, y: H * 0.78 };
    layout.yamal = { x: W * 0.38, y: H * 0.8 };
    layout.rival = { x: W * 0.58, y: H * 0.8 };
    layout.ground = H * 0.9;
    layout.ledY = H * 0.118;
  }

  function buildNet() {
    net = [];
    var g = layout.goal;
    var cols = 14;
    var rows = 8;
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
    var rows = 3;
    for (var r = 0; r < rows; r++) {
      var n = Math.floor(W / (9 - r));
      for (var i = 0; i < n; i++) {
        crowd.push({
          x: (i + 0.5) * (W / n) + (r % 2) * 3,
          y: H * 0.038 + r * 11,
          h: 7 + ((i + r) % 4),
          phase: Math.random() * Math.PI * 2,
          hue: (i + r) % 3 === 0 ? "#c8102e" : (i + r) % 3 === 1 ? "#1d4ed8" : "#f0c14b",
          jump: 0
        });
      }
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
      panenka: false,
      trailHue: "#f7f3ea",
      bounced: false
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
      committed: false,
      delay: 0,
      diveSpeed: 6.2,
      reach: g.w * 0.22,
      stretch: 0,
      scale: Math.max(1.62, g.h / 74),
      player: state.role === "keeper"
    };
  }

  function rippleNet(ix, iy) {
    for (var r = 0; r < net.length; r++) {
      for (var c = 0; c < net[r].length; c++) {
        var n = net[r][c];
        var dx = n.ox - ix;
        var dy = n.oy - iy;
        var d = Math.sqrt(dx * dx + dy * dy) + 8;
        var f = 120 / d;
        n.vx += (dx / d) * f * 0.55 + rand(-1.4, 1.4);
        n.vy += (dy / d) * f * 0.28 + rand(-0.4, 2.4);
      }
    }
  }

  function updateNet(dt) {
    for (var r = 0; r < net.length; r++) {
      for (var c = 0; c < net[r].length; c++) {
        var n = net[r][c];
        n.vx += (n.ox - n.x) * 16 * dt;
        n.vy += (n.oy - n.y) * 16 * dt;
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
    if (particles.length > 140) particles.splice(0, particles.length - 140);
  }

  function fireworks(x, y) {
    var colors = ["#f0c14b", "#c8102e", "#4ea1ff", "#f7f3ea", "#7dffb3"];
    for (var i = 0; i < 5; i++) burst(x + rand(-30, 30), y + rand(-16, 16), pick(colors), 16, 220);
  }

  function confetti() {
    var colors = ["#f0c14b", "#c8102e", "#4ea1ff", "#f7f3ea", "#22c55e"];
    for (var i = 0; i < 36; i++) {
      sparks.push({
        x: rand(0, W),
        y: rand(-20, H * 0.2),
        vx: rand(-40, 40),
        vy: rand(40, 140),
        life: rand(0.8, 1.6),
        max: 1.6,
        w: rand(3, 7),
        h: rand(5, 10),
        rot: rand(0, 6),
        color: pick(colors)
      });
    }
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
    for (var s = sparks.length - 1; s >= 0; s--) {
      var k = sparks[s];
      k.life -= dt;
      k.x += k.vx * dt;
      k.y += k.vy * dt;
      k.rot += dt * 8;
      if (k.life <= 0) sparks.splice(s, 1);
    }
  }

  function difficulty() {
    if (state.mode === "five") return clamp(state.kicks / 4, 0, 1);
    if (state.mode === "endless") return clamp(state.streak / 8, 0, 1);
    if (state.mode === "keeper") return clamp(state.saves / 7, 0, 1);
    if (state.mode === "shootout") {
      var step = shootout.sudden ? 5 + shootout.round : shootout.round;
      return clamp((step - 1) / 5, 0.18, 1);
    }
    return 0;
  }

  function familyFor(mode) {
    if (mode === "keeper") return "keeper";
    if (mode === "shootout") return "shootout";
    return "shooter";
  }

  function showBanner(text, kind) {
    bannerEl.hidden = false;
    bannerEl.textContent = text;
    bannerEl.className = "banner " + (kind || "");
    state.bannerTimer = 1.5;
    state.lastComment = text;
    if (tvComment) tvComment.textContent = text;
  }

  function hideBanner() {
    bannerEl.hidden = true;
  }

  function currentBest() {
    if (state.mode === "keeper") return store.bestKeeper;
    if (state.mode === "shootout") return store.bestShootout;
    if (state.mode === "endless") return store.bestStreak;
    return store.bestFive;
  }

  function tensionValue() {
    if (state.mode !== "shootout") return 20;
    var leftYou = Math.max(0, 5 - shootout.yourKicks);
    var leftThem = Math.max(0, 5 - shootout.theirKicks);
    var diff = Math.abs(shootout.you - shootout.them);
    var t = 28 + (5 - Math.min(leftYou, leftThem)) * 8 + (shootout.sudden ? 28 : 0) + (diff <= 1 ? 16 : 0);
    return clamp(t, 12, 100);
  }

  function renderTv() {
    if (!tvHud) return;
    var on = state.mode === "shootout" && !state.overlay;
    tvHud.hidden = !on;
    if (!on) return;
    tvScore.textContent = shootout.you + "–" + shootout.them;
    tvRound.textContent = shootout.sudden ? "Sudden death" : "Runde " + shootout.round + "/5";
    var html = '<div class="tv-pack">';
    for (var i = 0; i < 5; i++) {
      var m = shootout.yourMarks[i];
      html += "<i class=\"" + (m || "") + "\"></i>";
    }
    html += '</div><div class="tv-pack">';
    for (var j = 0; j < 5; j++) {
      var n = shootout.theirMarks[j];
      html += "<i class=\"" + (n || "") + "\"></i>";
    }
    html += "</div>";
    tvDots.innerHTML = html;
    var ten = tensionValue();
    tvTensionFill.style.width = ten + "%";
    tvTension.setAttribute("aria-valuenow", String(ten | 0));
  }

  function updateHud() {
    var shooterFive = state.mode === "five";
    var endless = state.mode === "endless";
    var keeperMode = state.mode === "keeper";
    var so = state.mode === "shootout";

    if (so) {
      scoreLabel.textContent = "Du";
      progressLabel.textContent = shootout.sudden ? "Sudden" : "Runde";
      bestLabel.textContent = "De";
      scoreValue.textContent = String(shootout.you);
      progressValue.textContent = shootout.sudden ? "SD" : shootout.round + "/5";
      bestValue.textContent = String(shootout.them);
    } else if (keeperMode) {
      scoreLabel.textContent = "Redninger";
      progressLabel.textContent = "Nivå";
      bestLabel.textContent = "Rekord";
      scoreValue.textContent = String(state.saves);
      progressValue.textContent = String(1 + Math.floor(state.saves / 3));
      bestValue.textContent = String(store.bestKeeper);
    } else {
      scoreLabel.textContent = shooterFive ? "Mål" : "Serie";
      progressLabel.textContent = shooterFive ? "Skudd" : "Nivå";
      bestLabel.textContent = "Rekord";
      scoreValue.textContent = String(shooterFive ? state.goals : state.streak);
      progressValue.textContent = shooterFive ? state.kicks + "/5" : String(1 + Math.floor(state.streak / 3));
      bestValue.textContent = String(shooterFive ? store.bestFive : store.bestStreak);
    }

    state.rank = rankFor(store.rankGoals);
    rankBadge.textContent = state.rank;
    powerMeter.setAttribute("aria-valuenow", String(state.charge));
    for (var i = 0; i < powerPips.length; i++) {
      powerPips[i].className = i < state.charge ? "on" : "";
    }
    powerWrap.classList.toggle("ready", state.superReady);
    powerWrap.hidden = state.role !== "shooter" || state.overlay;
    powerLabel.textContent = state.superReady ? "GULL-FINTE KLAR!" : (state.charge ? state.charge + "/3 mål" : "Lad opp med mål!");

    if (state.role === "keeper") heroName.innerHTML = "Keeperen <span>#1</span>";
    else heroName.innerHTML = "Lamine Yamal <span>#19</span>";

    overlayBest.textContent =
      "5 skudd: " + store.bestFive +
      "  ·  Serie: " + store.bestStreak +
      "  ·  Keeper: " + store.bestKeeper +
      "  ·  Konk: " + store.bestShootout;
    setModeButtons();
    renderTv();
  }

  function setModeButtons() {
    var buttons = document.querySelectorAll(".mode");
    for (var i = 0; i < buttons.length; i++) {
      var on = buttons[i].getAttribute("data-mode") === state.family;
      buttons[i].classList.toggle("is-on", on);
      buttons[i].setAttribute("aria-selected", on ? "true" : "false");
    }
  }

  function syncOverlayActions() {
    startPrimary.hidden = false;
    startSecondary.hidden = false;
    startTertiary.hidden = false;
    startQuaternary.hidden = false;
    startPrimary.textContent = "Skyt som Yamal";
    startSecondary.textContent = "Endeløs serie";
    startTertiary.textContent = "Stå i mål";
    startQuaternary.textContent = "Straffekonk";
    startPrimary.className = "play";
    startSecondary.className = "play ghost slim";
    startTertiary.className = "play keeper-play";
    startQuaternary.className = "play ghost";
    if (state.family === "keeper") {
      startTertiary.className = "play keeper-play";
      startPrimary.className = "play ghost";
    } else if (state.family === "shootout") {
      startQuaternary.className = "play";
      startPrimary.className = "play ghost";
    } else if (state.mode === "endless") {
      startSecondary.className = "play slim";
      startPrimary.className = "play ghost";
    }
  }

  function showOverlay(kind) {
    overlay.hidden = false;
    overlay.style.pointerEvents = "auto";
    state.overlay = true;
    syncOverlayActions();
    if (kind === "end") {
      if (state.mode === "five") {
        overlayKicker.textContent = "Lamine Yamal #19";
        overlayTitle.textContent = state.goals + " mål!";
        overlayLead.textContent = state.goals >= 5 ? "Full pott! Foppi-legende i kveld!" : "Sterkt kjempet! En runde til?";
      } else if (state.mode === "endless") {
        overlayKicker.textContent = "Lamine Yamal #19";
        overlayTitle.textContent = "Serie: " + state.streak;
        overlayLead.textContent = state.streak >= 6 ? "For en serie! Keeperen svetter!" : "GI ALDRI OPP! Prøv en gang til.";
      } else if (state.mode === "keeper") {
        overlayKicker.textContent = "Keeper #1";
        overlayTitle.textContent = state.saves + " redninger!";
        overlayLead.textContent = state.saves >= 6 ? "Du stengte buret! For en keeper!" : "Godt kjempet i mål! En runde til?";
      } else {
        overlayKicker.textContent = "Straffekonk";
        overlayTitle.textContent = shootout.you + "–" + shootout.them;
        overlayLead.textContent = shootout.you > shootout.them
          ? "Seier! Du tok både skudd og redninger!"
          : "Tøft oppgjør. Ta revansj i neste konk!";
      }
    } else {
      overlayKicker.textContent = "Kveldskamp · Champions-følelse";
      overlayTitle.textContent = "FOPPI";
      overlayLead.textContent = "Trykk Keeper, Skytter eller Straffekonk. Kampen starter med en gang.";
    }
    updateHud();
  }

  function hideOverlay() {
    overlay.hidden = true;
    overlay.style.pointerEvents = "none";
    state.overlay = false;
  }

  function startMode(mode) {
    unlockAudio();
    sfx.ui();
    sfx.whistle();
    if (mode === "shooter") mode = "five";
    if (mode === "endless") state.mode = "endless";
    else if (mode === "keeper") state.mode = "keeper";
    else if (mode === "shootout") state.mode = "shootout";
    else state.mode = "five";
    state.family = familyFor(state.mode);
    state.goals = 0;
    state.points = 0;
    state.kicks = 0;
    state.streak = 0;
    state.saves = 0;
    state.charge = 0;
    state.superReady = false;
    state.lastResult = "";
    state.lastSaveKind = "";
    state.emotion = "ready";
    state.celebrate = 0;
    state.wind = 0;
    state.bonus = null;
    state.zoom = 1;
    state.zoomTarget = 1;
    yamal.pose = "idle";
    rival.pose = "idle";
    shootout.round = 1;
    shootout.sudden = false;
    shootout.you = 0;
    shootout.them = 0;
    shootout.yourKicks = 0;
    shootout.theirKicks = 0;
    shootout.turn = "you";
    shootout.yourMarks = [];
    shootout.theirMarks = [];
    hideOverlay();
    hideBanner();
    setCrowdLevel(0.022);
    if (state.mode === "keeper" || (state.mode === "shootout" && shootout.turn === "them")) {
      beginKeeperTurn();
    } else {
      beginShooterTurn();
    }
    updateHud();
  }

  function beginShooterTurn() {
    state.role = "shooter";
    prepareKick();
    hintEl.textContent = "Sveip mot mål. Bøy sveipen for skru!";
  }

  function beginKeeperTurn() {
    state.role = "keeper";
    prepareDefend();
  }

  function prepareKick() {
    resetBall();
    resetKeeper();
    keeper.player = false;
    aim.active = false;
    aim.pts = [];
    diveAim.active = false;
    pendingShot = null;
    state.phase = "aim";
    state.emotion = "ready";
    state.diveHint = null;
    state.zoomTarget = 1.03;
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
    else hintEl.textContent = "Sveip mot mål. Bøy sveipen for skru!";
  }

  function planRivalShot() {
    var d = difficulty();
    var shot;
    if (test.shot) {
      shot = {
        aimX: clamp(test.shot.aimX, -1.05, 1.05),
        aimY: clamp(test.shot.aimY, 0.18, 0.96),
        power: clamp(test.shot.power == null ? 0.78 : test.shot.power, 0.4, 1),
        curve: test.shot.curve || -0.12,
        super: false,
        feint: false,
        panenka: false
      };
    } else {
      var corners = [-0.86, -0.62, 0.62, 0.86];
      var aimX = Math.random() < lerp(0.28, 0.12, d) ? rand(-0.22, 0.22) : pick(corners) + rand(-0.08, 0.08);
      var aimY = Math.random() < 0.48 ? rand(0.62, 0.92) : rand(0.22, 0.48);
      var feint = d > 0.42 && Math.random() < lerp(0.08, 0.22, d);
      shot = {
        aimX: clamp(aimX, -1.02, 1.02),
        aimY: aimY,
        power: lerp(0.58, 0.9, d) + rand(-0.04, 0.04),
        curve: rand(-0.22, 0.08),
        super: false,
        feint: feint,
        panenka: false
      };
    }
    var tellX = shot.feint ? -sign(shot.aimX || 1) * Math.abs(shot.aimX || 0.7) : shot.aimX;
    pendingShot = shot;
    pendingShot.tellX = tellX;
    pendingShot.tellY = shot.aimY;
    rival.lean = tellX;
    rival.plant = tellX;
    rival.look = tellX;
    rival.pose = "runup";
    rival.kick = 0;
  }

  function prepareDefend() {
    resetBall();
    resetKeeper();
    keeper.player = true;
    aim.active = false;
    diveAim.active = false;
    state.bonus = null;
    state.wind = 0;
    state.emotion = "ready";
    state.diveHint = null;
    state.zoomTarget = 1.05;
    yamal.pose = "idle";
    planRivalShot();
    var d = difficulty();
    state.tellTimer = test.freezeTell ? 99 : lerp(1.7, 1.05, d);
    state.flashTimer = lerp(0.85, 0.48, d);
    state.runup = 0;
    state.phase = "tell";
    hintEl.textContent = pendingShot.tellX < -0.25
      ? "Han lener mot venstre! Trykk eller sveip dit."
      : pendingShot.tellX > 0.25
        ? "Han lener mot høyre! Trykk eller sveip dit."
        : "Han sikter midt i mål. Hold deg klar!";
    sfx.tell();
  }

  function swipeCurve() {
    var pts = aim.pts;
    if (!pts || pts.length < 3) return 0;
    var ax = pts[0].x;
    var ay = pts[0].y;
    var bx = pts[pts.length - 1].x;
    var by = pts[pts.length - 1].y;
    var dx = bx - ax;
    var dy = by - ay;
    var len = Math.sqrt(dx * dx + dy * dy) || 1;
    var nx = -dy / len;
    var ny = dx / len;
    var maxDev = 0;
    for (var i = 1; i < pts.length - 1; i++) {
      var dev = (pts[i].x - ax) * nx + (pts[i].y - ay) * ny;
      if (Math.abs(dev) > Math.abs(maxDev)) maxDev = dev;
    }
    return clamp(maxDev / (W * 0.18), -1, 1);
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
    var bend = swipeCurve();
    var curve = clamp(bend * 0.85 - dx / (W * 2.4), -0.7, 0.7);
    var panenka = power < 0.5 && Math.abs(aimX) < 0.28 && aimY > 0.42 && aimY < 0.78;
    if (panenka) {
      power = 0.38;
      curve *= 0.2;
    }
    if (state.superReady) {
      curve -= 0.22;
      power = Math.max(power, 0.84);
    }
    return { aimX: aimX, aimY: aimY, power: power, curve: curve, super: state.superReady, panenka: panenka };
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

  function launchBall(shot) {
    var target = targetPoint(shot);
    ball.flying = true;
    ball.super = !!shot.super;
    ball.panenka = !!shot.panenka;
    ball.curve = shot.curve;
    ball.trailHue = shot.super ? "#f0c14b" : shot.power > 0.86 ? "#ff9f43" : "#f7f3ea";
    var flight = lerp(0.74, 0.38, shot.power);
    if (shot.panenka) flight = 0.92;
    if (state.role === "keeper") flight = lerp(0.7, 0.46, shot.power);
    ball.tx = target.x;
    ball.ty = target.y;
    ball.sx = ball.x;
    ball.sy = ball.y;
    ball.t = 0;
    ball.dur = flight;
    ball.power = shot.power;
    ball.aimX = shot.aimX;
    ball.aimY = shot.aimY;
    ball.bounced = false;
    state.phase = "flight";
    state.zoomTarget = 1.08;
  }

  function takeShot(shot) {
    if (!shot || state.phase !== "aim" || state.role !== "shooter") return;
    unlockAudio();
    launchBall(shot);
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

  function fireRivalShot() {
    if (!pendingShot || state.phase !== "tell") return;
    var shot = pendingShot;
    launchBall(shot);
    rival.pose = "kick";
    rival.kick = 0;
    sfx.kick();
    sfx.whoosh();
    if (!keeper.committed) {
      hintEl.textContent = "Kast deg! Trykk i målet eller sveip mot ballen!";
    }
  }

  function planKeeper(shot) {
    var g = layout.goal;
    var d = difficulty();
    keeper.reacting = false;
    keeper.committed = false;
    keeper.delay = lerp(0.24, 0.1, d);
    keeper.diveSpeed = lerp(5.6, 8.1, d);
    keeper.stretch = 0;
    if (shot.super) keeper.delay += 0.14;
    if (shot.panenka) keeper.delay += 0.08;

    var readChance = lerp(0.4, 0.86, d);
    var powerRead = shot.power > 0.82 ? 0.08 : 0;
    var guessX;
    var guessHigh = shot.aimY > 0.55;

    if (test.keeper === "stay") {
      guessX = 0;
      guessHigh = false;
    } else if (test.keeper === "left") {
      guessX = -0.9;
    } else if (test.keeper === "right") {
      guessX = 0.9;
    } else if (shot.super) {
      guessX = -sign(shot.aimX || 1) * rand(0.72, 0.98);
      guessHigh = !guessHigh && Math.random() < 0.55;
      readChance = 0.18;
    } else if (shot.panenka) {
      guessX = pick([-0.9, 0.9]);
      guessHigh = false;
      readChance = 0.2;
    } else if (Math.random() < readChance) {
      var err = lerp(0.22, 0.08, d) * (1.05 - powerRead);
      guessX = shot.aimX + rand(-err, err);
      if (Math.random() > lerp(0.55, 0.88, d)) guessHigh = !guessHigh;
    } else {
      guessX = pick([-0.9, -0.5, 0, 0.5, 0.9]);
      guessHigh = Math.random() < 0.5;
    }

    var shade = 0;
    if (!shot.super && state.kicks + state.streak > 0) {
      shade = clamp((shot.aimX || 0) * lerp(0.04, 0.12, d), -0.12, 0.12);
    }
    keeper.tx = clamp(g.x + g.w / 2 + clamp(guessX + shade, -1.05, 1.05) * (g.w * 0.4), g.x + 24, g.x + g.w - 24);
    keeper.high = guessHigh;
    keeper.ty = keeper.high ? g.y + g.h * 0.32 : g.y + g.h * 0.76;
    keeper.dir = keeper.tx < g.x + g.w / 2 - 4 ? -1 : keeper.tx > g.x + g.w / 2 + 4 ? 1 : 0;
    var reach = g.w * lerp(0.2, 0.275, d);
    if (shot.power > 0.88) reach *= 0.9;
    if (shot.super) reach *= 0.62;
    if (Math.abs(shot.aimX) > 0.78 && shot.aimY > 0.7) reach *= 0.86;
    keeper.reach = reach;
  }

  function glovePoint() {
    var reach = keeper.reach * (0.55 + keeper.dive * 0.7);
    return {
      x: keeper.x + keeper.dir * keeper.dive * reach * 0.72,
      y: keeper.y - keeper.dive * (keeper.high ? 22 : 6) * (keeper.scale / 1.6)
    };
  }

  function keeperDistance(x, y) {
    var glove = glovePoint();
    var body = Math.sqrt((x - keeper.x) * (x - keeper.x) + (y - keeper.y) * (y - keeper.y));
    var hands = Math.sqrt((x - glove.x) * (x - glove.x) + (y - glove.y) * (y - glove.y));
    return Math.min(body, hands);
  }

  function classifySave(x, y, inX, inY) {
    var g = layout.goal;
    var dist = keeperDistance(x, y);
    var nearPost = Math.abs(x - g.x) < 16 || Math.abs(x - (g.x + g.w)) < 16;
    var nearBar = Math.abs(y - g.y) < 16;
    var stretched = keeper.dive > 0.55 && Math.abs(keeper.x - (g.x + g.w / 2)) > g.w * 0.18;
    if (!(inX && inY)) return "";
    if (dist < keeper.reach * 0.72) return stretched && keeper.high ? "super" : "save";
    if (dist < keeper.reach * 1.08 && (nearPost || nearBar || stretched)) return "fingertip";
    if (dist < keeper.reach && keeper.dive > 0.35) return "save";
    return "";
  }

  function drama(kind) {
    if (kind === "cross" || kind === "bar" || kind === "super") {
      state.slowmo = 0.36;
      state.shake = kind === "bar" ? 16 : 14;
    } else {
      state.shake = 8;
    }
  }

  function applyShooterResult(result, x, y, corner, bonusHit, postIn) {
    state.lastResult = result;
    state.kicks += 1;
    state.resultTimer = result === "goal" && (corner || postIn || ball.panenka) ? 1.75 : 1.2;
    state.phase = "result";
    state.zoomTarget = 1;

    if (result === "goal") {
      var extra = 1;
      if (corner) extra += 1;
      if (ball.panenka) extra += 1;
      if (postIn) extra += 1;
      if (ball.super) extra += 1;
      state.goals += 1;
      state.points += extra;
      state.streak += 1;
      store.rankGoals += extra;
      if (state.mode === "five" && state.goals > store.bestFive) store.bestFive = state.goals;
      if (state.mode === "endless" && state.streak > store.bestStreak) store.bestStreak = state.streak;
      if (state.mode === "shootout") {
        shootout.you += 1;
        shootout.yourMarks.push("goal");
      }
      saveStore();
      if (!ball.super) {
        state.charge = Math.min(3, state.charge + 1);
        if (state.charge >= 3) state.superReady = true;
      }
      rippleNet(x, y);
      sfx.net();
      sfx.cheer();
      state.emotion = "joy";
      yamal.pose = "celebrate";
      state.celebrate = 1.5;
      burst(x, y, "#f0c14b", 22, 180);
      burst(W * 0.5, H * 0.2, "#c8102e", 12, 140);
      if (corner || ball.super || postIn || ball.panenka) {
        drama(corner || ball.super ? "cross" : "bar");
        fireworks(x, y);
        confetti();
        sfx.roar();
        if (ball.super) showBanner("YAMAL-MAGI!", "super");
        else if (ball.panenka) showBanner("PANENKA! ISKALD!", "super");
        else if (postIn) showBanner("STANG INN!", "super");
        else showBanner("I KRYSSEN!!", "super");
      } else if (bonusHit) {
        showBanner("BONUS I RUTA! SÅ LEKKERT!", "goal");
        burst(state.bonus.x, state.bonus.y, "#7dffb3", 18, 160);
      } else if (state.streak >= 3) {
        showBanner(pick(["BLOD, SVETTE OG TÅRER!", "KEEPEREN TAR DEN... NEI!", "FOR EN FINTE!"]), "goal");
      } else {
        showBanner(pick(["MÅL!", "DER SATT DEN!", "JAAA, YAMAL!"]), "goal");
      }
      hintEl.textContent = "Mål! Fortsett sånn!";
    } else if (result === "save" || result === "fingertip" || result === "super") {
      state.streak = 0;
      state.charge = 0;
      state.superReady = false;
      if (state.mode === "shootout") shootout.yourMarks.push("miss");
      sfx.save();
      if (result === "fingertip") sfx.fingertip();
      else sfx.glove();
      drama(result === "super" || result === "fingertip" ? "super" : "");
      state.emotion = "grit";
      yamal.pose = "grit";
      burst(keeper.x, keeper.y, "#9ad0ff", 14, 130);
      if (result === "fingertip") showBanner("FINGERTUPP! SÅ NÆRE!", "tip");
      else if (result === "super") showBanner("KEEPEREN I FULL STREKK!", "save");
      else showBanner(pick(["REDNING!", "KEEPEREN VAR VÅKEN!", "GI ALDRI OPP!"]), "save");
      state.lastResult = "save";
      hintEl.textContent = "Keeperen tok den! Neste skudd.";
    } else if (result === "post") {
      state.streak = 0;
      state.charge = 0;
      state.superReady = false;
      if (state.mode === "shootout") shootout.yourMarks.push("miss");
      sfx.post();
      drama("bar");
      state.emotion = "grit";
      yamal.pose = "grit";
      showBanner(pick(["I STOLPEN!", "TVERRLIGGER!", "SÅ NÆRE!"]), "miss");
      hintEl.textContent = "I stolpen! Prøv igjen.";
    } else {
      state.streak = 0;
      state.charge = 0;
      state.superReady = false;
      if (state.mode === "shootout") shootout.yourMarks.push("miss");
      sfx.miss();
      state.emotion = "grit";
      yamal.pose = "grit";
      showBanner(pick(["UTENFOR!", "NESTE SKUDD!", "DU KLARER DET!"]), "miss");
      hintEl.textContent = "Utenfor. Sikt mer mot mål!";
    }
    if (state.mode === "shootout") shootout.yourKicks += 1;
    updateHud();
  }

  function applyKeeperResult(result, x, y) {
    var saved = result === "save" || result === "fingertip" || result === "super" || result === "post" || result === "miss";
    state.resultTimer = 1.3;
    state.phase = "result";
    state.lastSaveKind = result;
    state.zoomTarget = 1;

    if (saved && result !== "goal") {
      state.saves += 1;
      state.streak += 1;
      store.rankGoals += 1;
      if (state.mode === "keeper" && state.saves > store.bestKeeper) store.bestKeeper = state.saves;
      if (state.mode === "shootout") shootout.theirMarks.push(result === "post" || result === "miss" ? "miss" : "save");
      saveStore();
      state.emotion = "joy";
      state.celebrate = 1.3;
      if (result === "fingertip") {
        sfx.fingertip();
        sfx.glove();
        sfx.post();
        drama("bar");
        burst(x, y, "#b8f0ff", 18, 150);
        showBanner("I TVERRLIGGEREN!", "tip");
        state.lastResult = "fingertip";
      } else if (result === "super") {
        sfx.save();
        sfx.roar();
        drama("super");
        fireworks(keeper.x, keeper.y);
        confetti();
        showBanner("VERDENSKLASSE REDNING!", "super");
        state.lastResult = "super";
      } else if (result === "post" || result === "miss") {
        if (result === "post") sfx.post();
        else sfx.miss();
        drama(result === "post" ? "bar" : "");
        showBanner(result === "post" ? "I STOLPEN! HELDIG DER!" : "UTENFOR! GODT STÅTT!", "save");
        state.lastResult = result;
      } else {
        sfx.glove();
        sfx.save();
        sfx.cheer();
        state.shake = 8;
        burst(keeper.x, keeper.y, "#9ad0ff", 14, 130);
        showBanner(pick(["REDNING!", "DER TOK DU DEN!", "HANSKENE SATT!"]), "save");
        state.lastResult = "save";
      }
      hintEl.textContent = "Redning! Gjør deg klar til neste skudd.";
    } else {
      state.streak = 0;
      if (state.mode === "shootout") {
        shootout.them += 1;
        shootout.theirMarks.push("goal");
      }
      sfx.net();
      rippleNet(x, y);
      state.shake = 10;
      state.emotion = "grit";
      showBanner(pick(["MÅL IMOT...", "NESTE GANG TAR DU DEN!", "HOLD HAKEN OPPE!"]), "miss");
      state.lastResult = "goal";
      hintEl.textContent = "Mål imot. Les neste tilløp!";
    }
    if (state.mode === "shootout") shootout.theirKicks += 1;
    updateHud();
  }

  function resolveShot() {
    var g = layout.goal;
    var x = ball.x;
    var y = ball.y;
    var inX = x > g.x + 4 && x < g.x + g.w - 4;
    var inY = y > g.y + 2 && y < g.y + g.h + 2;
    var post = Math.abs(x - g.x) < 8 || Math.abs(x - (g.x + g.w)) < 8;
    var bar = Math.abs(y - g.y) < 8 && x > g.x && x < g.x + g.w;
    var postIn = false;
    if ((post || bar) && ball.power > 0.72 && Math.random() < 0.42) {
      postIn = true;
      inX = true;
      inY = true;
      x = clamp(x, g.x + 10, g.x + g.w - 10);
      y = clamp(y + 10, g.y + 10, g.y + g.h - 8);
      ball.x = x;
      ball.y = y;
    }
    var saveKind = postIn ? "" : classifySave(x, y, inX, inY);
    var corner = inX && inY && (x < g.x + g.w * 0.22 || x > g.x + g.w * 0.78) && y < g.y + g.h * 0.38;
    var bonusHit = false;
    if (state.bonus) {
      var bx = x - state.bonus.x;
      var by = y - state.bonus.y;
      bonusHit = Math.sqrt(bx * bx + by * by) < state.bonus.r + 8;
    }

    var result;
    if (saveKind) result = saveKind;
    else if (inX && inY) result = "goal";
    else if (bar || post) result = "post";
    else result = "miss";

    ball.flying = false;
    if (state.role === "keeper") applyKeeperResult(result, x, y);
    else applyShooterResult(result, x, y, corner, bonusHit, postIn);
  }

  function shootoutFinished() {
    if (!shootout.sudden) {
      if (shootout.yourKicks >= 5 && shootout.theirKicks >= 5) {
        if (shootout.you !== shootout.them) return true;
        shootout.sudden = true;
        shootout.round = 1;
        return false;
      }
      return false;
    }
    if (shootout.yourKicks > 5 && shootout.theirKicks > 5 && shootout.yourKicks === shootout.theirKicks) {
      return shootout.you !== shootout.them;
    }
    return false;
  }

  function afterResult() {
    if (state.mode === "five" && state.kicks >= 5) {
      endGame();
      return;
    }
    if (state.mode === "endless" && state.lastResult !== "goal") {
      endGame();
      return;
    }
    if (state.mode === "keeper" && state.lastResult === "goal") {
      endGame();
      return;
    }
    if (state.mode === "shootout") {
      if (shootout.turn === "you") {
        shootout.turn = "them";
        beginKeeperTurn();
        updateHud();
        return;
      }
      shootout.turn = "you";
      if (shootout.yourKicks >= 5 && shootout.theirKicks >= 5 && !shootout.sudden && shootout.you === shootout.them) {
        shootout.sudden = true;
        shootout.round = 1;
      } else if (!shootout.sudden) {
        shootout.round = Math.min(5, shootout.yourKicks + 1);
      } else {
        shootout.round += 1;
      }
      if (shootoutFinished()) {
        if (shootout.you > shootout.them) {
          store.bestShootout = Math.max(store.bestShootout, shootout.you);
          store.rankGoals += 2;
          saveStore();
        }
        endGame();
        return;
      }
      beginShooterTurn();
      updateHud();
      return;
    }
    if (state.role === "keeper") beginKeeperTurn();
    else prepareKick();
  }

  function endGame() {
    state.phase = "over";
    showOverlay("end");
    hintEl.textContent = "Velg modus og spill igjen!";
    setCrowdLevel(0.018);
  }

  function commitDive(nx, ny, fromPlayer) {
    var g = layout.goal;
    nx = clamp(nx, -1.12, 1.12);
    ny = clamp(ny, 0.12, 1.05);
    keeper.committed = true;
    keeper.reacting = true;
    keeper.tx = clamp(g.x + g.w / 2 + nx * (g.w * 0.42), g.x + 22, g.x + g.w - 22);
    keeper.high = ny > 0.55;
    keeper.ty = keeper.high ? g.y + g.h * (ny > 0.82 ? 0.26 : 0.36) : g.y + g.h * 0.76;
    keeper.dir = nx < -0.12 ? -1 : nx > 0.12 ? 1 : 0;
    keeper.reach = g.w * (fromPlayer ? 0.27 : 0.22);
    keeper.diveSpeed = fromPlayer ? 8.2 : keeper.diveSpeed;
    state.diveHint = { x: keeper.tx, y: keeper.ty };
    if (fromPlayer) sfx.dive();
  }

  function diveFromPointer() {
    var g = layout.goal;
    var dx = diveAim.x1 - diveAim.x0;
    var dy = diveAim.y1 - diveAim.y0;
    var dist = Math.sqrt(dx * dx + dy * dy);
    var nx;
    var ny;
    if (dist < 18) {
      nx = ((diveAim.x1 - (g.x + g.w / 2)) / (g.w * 0.5));
      ny = 1 - ((diveAim.y1 - g.y) / g.h);
    } else {
      nx = clamp(dx / (W * 0.26), -1.1, 1.1);
      ny = clamp(0.42 + (-dy) / (H * 0.32), 0.16, 1);
    }
    commitDive(nx, ny, true);
  }

  function updateKeeperMotion(dt) {
    if (state.role === "shooter") {
      if (!keeper.reacting) {
        keeper.delay -= dt;
        if (keeper.delay <= 0) keeper.reacting = true;
      }
    }
    if (keeper.reacting || keeper.committed) {
      keeper.dive = Math.min(1, keeper.dive + dt * keeper.diveSpeed);
      keeper.stretch = Math.min(1, keeper.stretch + dt * 5.5);
      var follow = 1 - Math.pow(0.0004, dt);
      keeper.x = lerp(keeper.x, keeper.tx, follow);
      keeper.y = lerp(keeper.y, keeper.ty, follow);
      var g = layout.goal;
      keeper.x = clamp(keeper.x, g.x + 22, g.x + g.w - 22);
      keeper.y = clamp(keeper.y, g.y + 18, g.y + g.h - 8);
    }
  }

  function updateFlight(dt) {
    ball.t += dt / ball.dur;
    var t = clamp(ball.t, 0, 1);
    var ease = 1 - Math.pow(1 - t, ball.panenka ? 1.35 : 2.1);
    var curve = Math.sin(t * Math.PI) * ball.curve * W * 0.2;
    var loft = ball.panenka ? H * 0.16 : H * 0.08 * ball.power;
    ball.x = lerp(ball.sx, ball.tx, ease) + curve + state.wind * t * 8;
    ball.y = lerp(ball.sy, ball.ty, ease) - Math.sin(t * Math.PI) * loft;
    ball.z = t;
    ball.rot += (8 + ball.power * 10 + Math.abs(ball.curve) * 8) * dt;
    ball.r = lerp(Math.max(11, W * 0.032), Math.max(6, W * 0.018), t);
    trail.push({ x: ball.x, y: ball.y, r: ball.r, life: ball.super || ball.power > 0.86 ? 0.4 : 0.28, super: ball.super, hot: ball.power > 0.86 });
    if (trail.length > 22) trail.shift();

    updateKeeperMotion(dt);
    yamal.kick = Math.min(1, yamal.kick + dt * 5);
    rival.kick = Math.min(1, rival.kick + dt * 5);

    if (t >= 1) resolveShot();
  }

  function updateTell(dt) {
    state.runup = Math.min(1, state.runup + dt * 0.78);
    rival.t += dt;
    if (!test.freezeTell) {
      state.tellTimer -= dt;
      state.flashTimer -= dt;
    }
    if (state.tellTimer <= 0) fireRivalShot();
  }

  function update(dt) {
    var real = dt;
    if (state.slowmo < 1) {
      dt *= state.slowmo;
      state.slowmo = Math.min(1, state.slowmo + real * 0.55);
    }
    state.zoom = lerp(state.zoom, state.zoomTarget, 1 - Math.pow(0.0008, real));
    if (state.shake > 0) state.shake = Math.max(0, state.shake - real * 28);
    if (state.bannerTimer > 0) {
      state.bannerTimer -= real;
      if (state.bannerTimer <= 0) hideBanner();
    }
    if (state.celebrate > 0) state.celebrate -= real;
    yamal.t += real;
    rival.t += real;
    ledOffset += real * 46;
    updateNet(real);
    updateParticles(real);
    for (var i = trail.length - 1; i >= 0; i--) {
      trail[i].life -= real;
      if (trail[i].life <= 0) trail.splice(i, 1);
    }
    for (var c = 0; c < crowd.length; c++) {
      crowd[c].jump = state.celebrate > 0 ? 1 : 0;
    }

    if (state.phase === "tell") updateTell(dt);
    if (state.phase === "flight") updateFlight(dt);
    if (state.phase === "result") {
      state.resultTimer -= real;
      if (keeper.committed || keeper.reacting) updateKeeperMotion(dt);
      if (state.resultTimer <= 0) afterResult();
    }
    if (state.phase === "aim" || state.phase === "menu" || state.phase === "tell") {
      var home = layout.goal.x + layout.goal.w / 2;
      if (!keeper.committed) {
        keeper.x = lerp(keeper.x, home + Math.sin(yamal.t * 1.8) * 12, 0.08);
        keeper.dive = lerp(keeper.dive, 0, 0.12);
        keeper.stretch = lerp(keeper.stretch, 0, 0.1);
      } else {
        updateKeeperMotion(dt);
      }
    }
  }

  function drawSky(t) {
    var sky = ctx.createLinearGradient(0, 0, 0, H * 0.32);
    sky.addColorStop(0, "#050814");
    sky.addColorStop(0.55, "#10183a");
    sky.addColorStop(1, "#152044");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H * 0.34);

    ctx.save();
    ctx.globalAlpha = 0.28;
    for (var i = 0; i < 4; i++) {
      var lx = W * (0.16 + i * 0.23);
      ctx.fillStyle = "#ffe9a8";
      ctx.beginPath();
      ctx.arc(lx, 8, 5, 0, Math.PI * 2);
      ctx.fill();
      var beam = ctx.createLinearGradient(lx, 0, lx + Math.sin(t * 0.4 + i) * 30, H * 0.58);
      beam.addColorStop(0, "rgba(255, 236, 180, 0.95)");
      beam.addColorStop(1, "rgba(255, 236, 180, 0)");
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(lx - 7, 0);
      ctx.lineTo(lx + 7, 0);
      ctx.lineTo(lx + 78 + Math.sin(t + i) * 18, H * 0.64);
      ctx.lineTo(lx - 78 + Math.sin(t + i) * 18, H * 0.64);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    ctx.fillStyle = "#0a1020";
    ctx.fillRect(0, H * 0.028, W, H * 0.09);
    ctx.fillStyle = "#121a30";
    ctx.fillRect(0, H * 0.028, W, 6);
    for (var c = 0; c < crowd.length; c++) {
      var p = crowd[c];
      var bob = Math.sin(t * 6 + p.phase) * (p.jump ? 4.4 : 1.3);
      ctx.fillStyle = p.hue;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y + bob, 3.1, p.h * 0.45, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#f1d2b0";
      ctx.beginPath();
      ctx.arc(p.x, p.y - 5 + bob, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    var ledY = layout.ledY;
    ctx.fillStyle = "#05070f";
    ctx.fillRect(0, ledY, W, 16);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, ledY, W, 16);
    ctx.clip();
    ctx.fillStyle = "#7dffb3";
    ctx.font = "bold 10px sans-serif";
    ctx.textAlign = "left";
    var text = "FOPPI  •  BLOD, SVETTE OG TÅRER  •  YAMAL #19  •  ";
    var tw = ctx.measureText(text).width;
    var x = -((ledOffset % tw) + tw) % tw;
    while (x < W + tw) {
      ctx.fillText(text, x, ledY + 12);
      x += tw;
    }
    ctx.restore();
  }

  function drawPitch() {
    var top = H * 0.3;
    for (var i = 0; i < 12; i++) {
      var y0 = lerp(top, H, i / 12);
      var y1 = lerp(top, H, (i + 1) / 12);
      ctx.fillStyle = i % 2 ? "#1f8a3c" : "#166b2e";
      ctx.beginPath();
      ctx.moveTo(lerp(W * 0.16, 0, i / 12), y0);
      ctx.lineTo(lerp(W * 0.84, W, i / 12), y0);
      ctx.lineTo(lerp(W * 0.84, W, (i + 1) / 12), y1);
      ctx.lineTo(lerp(W * 0.16, 0, (i + 1) / 12), y1);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.03)";
      ctx.fillRect(0, y0, W, 1);
    }
    ctx.strokeStyle = "rgba(247,243,234,0.6)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(W * 0.16, top);
    ctx.lineTo(0, H);
    ctx.moveTo(W * 0.84, top);
    ctx.lineTo(W, H);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(W * 0.28, H * 0.46);
    ctx.lineTo(W * 0.18, H * 0.62);
    ctx.lineTo(W * 0.82, H * 0.62);
    ctx.lineTo(W * 0.72, H * 0.46);
    ctx.closePath();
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
    ctx.fillStyle = "rgba(8, 16, 28, 0.38)";
    ctx.fillRect(g.x, g.y, g.w, g.h);

    ctx.strokeStyle = "rgba(230, 236, 245, 0.58)";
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

  function drawTell() {
    if (state.role !== "keeper" || !pendingShot) return;
    if (state.phase !== "tell" && state.phase !== "flight") return;
    var g = layout.goal;
    var tx = g.x + g.w / 2 + pendingShot.tellX * (g.w * 0.42);
    var ty = g.y + g.h - pendingShot.tellY * g.h;
    var pulse = 0.45 + Math.sin(rival.t * 10) * 0.2;
    if (state.phase === "tell" && state.flashTimer > 0) {
      ctx.save();
      ctx.globalAlpha = pulse;
      ctx.strokeStyle = "#ffe08a";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(tx, ty, 16, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(ball.x, ball.y);
      ctx.quadraticCurveTo((ball.x + tx) / 2, (ball.y + ty) / 2 - 24, tx, ty);
      ctx.stroke();
      ctx.restore();
    }
    if (state.diveHint && (state.phase === "tell" || state.phase === "flight")) {
      ctx.save();
      ctx.strokeStyle = "rgba(154,208,255,0.9)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(state.diveHint.x, state.diveHint.y, 12, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawKeeper() {
    var x = keeper.x;
    var y = keeper.y;
    var dive = keeper.dive;
    var stretch = keeper.stretch;
    var dir = keeper.dir || 0;
    var s = keeper.scale || 1.6;
    var kit = keeper.player ? "#16a34a" : "#f59e0b";
    var glove = keeper.player ? "#f8fafc" : "#f7f3ea";
    var bounce = dive < 0.12 ? Math.sin(yamal.t * 7) * 1.4 : 0;
    ctx.save();
    ctx.translate(x, y + bounce);
    ctx.scale(s, s);
    ctx.rotate(dive * dir * 0.42);
    ctx.fillStyle = "rgba(0,0,0,0.25)";
    ctx.beginPath();
    ctx.ellipse(dir * dive * 6, 22, 16 + dive * 12, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#1f2937";
    ctx.fillRect(-8, 8, 6, 15 - dive * 4);
    ctx.fillRect(2, 8, 6, 15 - dive * 4);
    ctx.fillStyle = kit;
    ctx.fillRect(-12, -9, 24, 19);
    ctx.fillStyle = "#111827";
    ctx.fillRect(-12, -2, 24, 3);
    if (keeper.player) {
      ctx.fillStyle = "#f0c14b";
      ctx.font = "bold 9px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("1", 0, 4);
    }
    ctx.fillStyle = "#f1d2b0";
    ctx.beginPath();
    ctx.arc(dir * dive * 2, -16, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#1f130c";
    ctx.beginPath();
    ctx.arc(dir * dive * 2, -19, 8, Math.PI, 0);
    ctx.fill();

    var lead = 16 + dive * 26 + stretch * 12;
    var trailArm = 14 + dive * 8;
    var lift = dive * (keeper.high ? 22 : 5);
    var leftArm = dir < 0 ? lead : trailArm;
    var rightArm = dir > 0 ? lead : trailArm;
    if (!dir) {
      leftArm = 16 + dive * 10 + stretch * 6;
      rightArm = leftArm;
    }
    ctx.strokeStyle = "#f1d2b0";
    ctx.lineWidth = 4.6;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-10, -4);
    ctx.lineTo(-leftArm, -8 - lift - (dir < 0 ? dive * 6 : 0));
    ctx.moveTo(10, -4);
    ctx.lineTo(rightArm, -8 - lift - (dir > 0 ? dive * 6 : 0));
    ctx.stroke();
    ctx.fillStyle = glove;
    ctx.beginPath();
    ctx.arc(-leftArm, -8 - lift - (dir < 0 ? dive * 6 : 0), 5.6, 0, Math.PI * 2);
    ctx.arc(rightArm, -8 - lift - (dir > 0 ? dive * 6 : 0), 5.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawStriker(who) {
    var isRival = who === "rival";
    var actor = isRival ? rival : yamal;
    var x = isRival ? layout.rival.x : layout.yamal.x;
    var y = isRival ? layout.rival.y : layout.yamal.y;
    var pose = actor.pose;
    var kick = actor.kick;
    var s = Math.max(1.25, W / 300);
    var lean = isRival ? rival.lean * 8 : 0;
    var run = isRival && pose === "runup" ? state.runup * 18 : 0;
    ctx.save();
    ctx.translate(x + lean, y + run);
    ctx.scale(s, s);
    if (pose === "celebrate") ctx.translate(0, -Math.abs(Math.sin(actor.t * 10)) * 10);
    if (pose === "runup") ctx.translate(0, Math.sin(actor.t * 12) * 2);
    ctx.fillStyle = "rgba(0,0,0,0.28)";
    ctx.beginPath();
    ctx.ellipse(6, 28, 18, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = isRival ? "#e5e7eb" : "#1d4ed8";
    ctx.fillRect(-8, 10, 7, 18);
    ctx.fillRect(3, 10, 7, 18);
    ctx.fillStyle = isRival ? "#111827" : "#f7f3ea";
    ctx.fillRect(-8, 24, 7, 4);
    ctx.fillRect(3, 24, 7, 4);

    ctx.save();
    ctx.beginPath();
    ctx.rect(-14, -16, 28, 28);
    ctx.clip();
    for (var i = 0; i < 6; i++) {
      ctx.fillStyle = isRival ? (i % 2 ? "#111827" : "#f8fafc") : (i % 2 ? "#c8102e" : "#1d4ed8");
      ctx.fillRect(-14 + i * 5, -16, 5, 28);
    }
    ctx.restore();
    ctx.fillStyle = isRival ? "#111827" : "#f0c14b";
    ctx.font = "bold 11px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(isRival ? "9" : "19", 0, 2);

    ctx.fillStyle = isRival ? "#e0b089" : "#c68642";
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

    ctx.strokeStyle = isRival ? "#e0b089" : "#c68642";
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
      ctx.lineTo(-18 + lean, 4);
      ctx.moveTo(12, -8);
      ctx.lineTo(16 + kick * 4, 6);
    }
    ctx.stroke();

    if (pose === "kick") {
      ctx.beginPath();
      ctx.moveTo(-4, 26);
      ctx.lineTo(-10 - kick * 16, 18 - kick * 8);
      ctx.stroke();
    }

    if (isRival && (pose === "runup" || state.phase === "tell")) {
      ctx.fillStyle = "#111827";
      ctx.beginPath();
      ctx.ellipse(rival.look * 3, -24, 1.5, 2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(240,193,75,0.9)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(rival.plant * 10, 28);
      ctx.lineTo(rival.plant * 18, 34);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawBall() {
    for (var i = 0; i < trail.length; i++) {
      var tr = trail[i];
      ctx.globalAlpha = clamp(tr.life / 0.32, 0, 1) * 0.6;
      ctx.fillStyle = tr.super ? "#f0c14b" : tr.hot ? "#ff9f43" : "#f7f3ea";
      ctx.beginPath();
      ctx.arc(tr.x, tr.y, tr.r * (tr.hot ? 0.9 : 0.7), 0, Math.PI * 2);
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
    if (aim.pts.length) {
      ctx.moveTo(aim.pts[0].x, aim.pts[0].y);
      for (var i = 1; i < aim.pts.length; i++) ctx.lineTo(aim.pts[i].x, aim.pts[i].y);
    } else {
      ctx.moveTo(aim.x0, aim.y0);
      ctx.lineTo(aim.x1, aim.y1);
    }
    ctx.stroke();
    ctx.setLineDash([]);
    if (shot) {
      var target = targetPoint(shot);
      var g = layout.goal;
      ctx.strokeStyle = shot.super ? "#f0c14b" : "#7dffb3";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(ball.x, ball.y);
      ctx.quadraticCurveTo((ball.x + target.x) / 2 + shot.curve * 50, (ball.y + target.y) / 2 - 30, target.x, target.y);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(target.x, target.y, 10 + shot.power * 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "rgba(240,193,75,0.9)";
      ctx.fillRect(16, H - 18, (W - 32) * shot.power, 8);
      ctx.strokeStyle = "rgba(247,243,234,0.4)";
      ctx.strokeRect(16, H - 18, W - 32, 8);
      if (Math.abs(shot.curve) > 0.22) {
        ctx.fillStyle = "#ffe08a";
        ctx.font = "bold 12px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(shot.curve > 0 ? "Skru høyre" : "Skru venstre", W / 2, H - 26);
      }
      if (target.x < g.x || target.x > g.x + g.w || target.y < g.y) {
        ctx.fillStyle = "#ffb4b4";
        ctx.font = "bold 12px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("Sikt mer mot mål", W / 2, g.y + g.h + 18);
      }
    }
    ctx.restore();
  }

  function drawDiveAim() {
    if (!diveAim.active || (state.phase !== "tell" && state.phase !== "flight")) return;
    ctx.save();
    ctx.strokeStyle = "rgba(154,208,255,0.9)";
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(diveAim.x0, diveAim.y0);
    ctx.lineTo(diveAim.x1, diveAim.y1);
    ctx.stroke();
    ctx.restore();
  }

  function drawWind() {
    if (!state.wind || state.phase === "menu" || state.role === "keeper") return;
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
    for (var s = 0; s < sparks.length; s++) {
      var k = sparks[s];
      ctx.save();
      ctx.globalAlpha = clamp(k.life / k.max, 0, 1);
      ctx.translate(k.x, k.y);
      ctx.rotate(k.rot);
      ctx.fillStyle = k.color;
      ctx.fillRect(-k.w / 2, -k.h / 2, k.w, k.h);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  function draw() {
    ctx.save();
    var zx = W / 2;
    var zy = H * 0.52;
    ctx.translate(zx, zy);
    ctx.scale(state.zoom, state.zoom);
    ctx.translate(-zx, -zy);
    if (state.shake > 0) {
      ctx.translate(rand(-state.shake, state.shake), rand(-state.shake, state.shake));
    }
    drawSky(yamal.t);
    drawPitch();
    drawGoal();
    drawTell();
    drawKeeper();
    if (state.role === "keeper") drawStriker("rival");
    else drawStriker("yamal");
    drawAim();
    drawDiveAim();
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
    var src = ev;
    if (ev.changedTouches && ev.changedTouches[0]) src = ev.changedTouches[0];
    else if (ev.touches && ev.touches[0]) src = ev.touches[0];
    return {
      x: (src.clientX - rect.left) * (W / rect.width),
      y: (src.clientY - rect.top) * (H / rect.height)
    };
  }

  function keeperCanDive() {
    return state.role === "keeper" && !state.overlay && (state.phase === "tell" || state.phase === "flight") && !keeper.committed;
  }

  function pointerIdOf(ev) {
    if (ev.pointerId != null) return ev.pointerId;
    if (ev.changedTouches && ev.changedTouches[0]) return ev.changedTouches[0].identifier;
    return 1;
  }

  function onPointerDown(ev) {
    if (state.overlay) return;
    if (ev.cancelable) ev.preventDefault();
    unlockAudio();
    var p = canvasPoint(ev);
    var id = pointerIdOf(ev);
    if (state.role === "shooter" && state.phase === "aim") {
      aim.active = true;
      aim.pointerId = id;
      aim.x0 = p.x;
      aim.y0 = p.y;
      aim.x1 = p.x;
      aim.y1 = p.y;
      aim.pts = [{ x: p.x, y: p.y }];
    } else if (keeperCanDive()) {
      diveAim.active = true;
      diveAim.pointerId = id;
      diveAim.x0 = p.x;
      diveAim.y0 = p.y;
      diveAim.x1 = p.x;
      diveAim.y1 = p.y;
    }
    try { if (ev.pointerId != null) canvas.setPointerCapture(ev.pointerId); } catch (e) {}
  }

  function onPointerMove(ev) {
    var p = canvasPoint(ev);
    var id = pointerIdOf(ev);
    if (aim.active && (aim.pointerId == null || id === aim.pointerId)) {
      if (ev.cancelable) ev.preventDefault();
      aim.x1 = p.x;
      aim.y1 = p.y;
      aim.pts.push({ x: p.x, y: p.y });
      if (aim.pts.length > 40) aim.pts.shift();
    }
    if (diveAim.active && (diveAim.pointerId == null || id === diveAim.pointerId)) {
      if (ev.cancelable) ev.preventDefault();
      diveAim.x1 = p.x;
      diveAim.y1 = p.y;
    }
  }

  function onPointerUp(ev) {
    var p = canvasPoint(ev);
    var id = pointerIdOf(ev);
    if (aim.active && (aim.pointerId == null || id === aim.pointerId)) {
      if (ev.cancelable) ev.preventDefault();
      aim.x1 = p.x;
      aim.y1 = p.y;
      var shot = shotFromAim();
      aim.active = false;
      aim.pointerId = null;
      if (shot) takeShot(shot);
    }
    if (diveAim.active && (diveAim.pointerId == null || id === diveAim.pointerId)) {
      if (ev.cancelable) ev.preventDefault();
      diveAim.x1 = p.x;
      diveAim.y1 = p.y;
      diveAim.active = false;
      diveAim.pointerId = null;
      if (keeperCanDive()) diveFromPointer();
    }
  }

  function shootProgrammatic(nx, ny, power) {
    var shot = {
      aimX: clamp(nx, -1.2, 1.2),
      aimY: clamp(ny, 0.1, 1.15),
      power: clamp(power == null ? 0.9 : power, 0.3, 1),
      curve: -0.28,
      super: state.superReady,
      panenka: false
    };
    if (state.phase !== "aim" || state.role !== "shooter") return false;
    takeShot(shot);
    return true;
  }

  function diveProgrammatic(nx, ny) {
    if (!keeperCanDive()) return false;
    commitDive(nx, ny == null ? 0.45 : ny, true);
    return true;
  }

  function bindTap(el, handler) {
    if (!el) return;
    var down = false;
    var lastFire = 0;
    function fire(ev) {
      var now = Date.now();
      if (now - lastFire < 320) return;
      lastFire = now;
      lastTapAt = now;
      handler(ev);
    }
    el.addEventListener("pointerdown", function (ev) {
      down = true;
      el.classList.add("is-press");
      unlockAudio();
    });
    el.addEventListener("pointerup", function (ev) {
      el.classList.remove("is-press");
      if (!down) return;
      down = false;
      if (ev.pointerType === "mouse" && ev.button !== 0) return;
      fire(ev);
    });
    el.addEventListener("pointercancel", function () {
      down = false;
      el.classList.remove("is-press");
    });
    el.addEventListener("touchend", function (ev) {
      el.classList.remove("is-press");
      if (!down && Date.now() - lastTapAt < 280) return;
      down = false;
      if (ev.cancelable) ev.preventDefault();
      fire(ev);
    }, { passive: false });
    el.addEventListener("click", function (ev) {
      ev.preventDefault();
      fire(ev);
    });
  }

  canvas.addEventListener("pointerdown", onPointerDown);
  canvas.addEventListener("pointermove", onPointerMove);
  canvas.addEventListener("pointerup", onPointerUp);
  canvas.addEventListener("pointercancel", onPointerUp);
  window.addEventListener("pointerup", onPointerUp);
  canvas.addEventListener("touchstart", function (e) {
    if (e.cancelable) e.preventDefault();
    if (!window.PointerEvent) onPointerDown(e);
  }, { passive: false });
  canvas.addEventListener("touchmove", function (e) {
    if (e.cancelable) e.preventDefault();
    if (!window.PointerEvent) onPointerMove(e);
  }, { passive: false });
  canvas.addEventListener("touchend", function (e) {
    if (e.cancelable) e.preventDefault();
    if (!window.PointerEvent) onPointerUp(e);
  }, { passive: false });

  window.addEventListener("keydown", function (ev) {
    if (state.overlay) return;
    if (!keeperCanDive()) return;
    var key = ev.key;
    if (key === "ArrowLeft") { ev.preventDefault(); commitDive(-0.9, 0.4, true); }
    else if (key === "ArrowRight") { ev.preventDefault(); commitDive(0.9, 0.4, true); }
    else if (key === "ArrowUp") { ev.preventDefault(); commitDive(keeper.dir || 0, 0.88, true); }
    else if (key === "ArrowDown") { ev.preventDefault(); commitDive(0, 0.28, true); }
    else if (key === " " || key === "Spacebar") { ev.preventDefault(); commitDive(0, 0.5, true); }
  });

  bindTap(startPrimary, function () { startMode("five"); });
  bindTap(startSecondary, function () { startMode("endless"); });
  bindTap(startTertiary, function () { startMode("keeper"); });
  bindTap(startQuaternary, function () { startMode("shootout"); });

  document.querySelectorAll(".mode").forEach(function (btn) {
    bindTap(btn, function () {
      var family = btn.getAttribute("data-mode");
      startMode(family === "shooter" ? "five" : family);
    });
  });

  bindTap(muteBtn, function () {
    unlockAudio();
    audio.muted = !audio.muted;
    store.muted = audio.muted;
    saveStore();
    setCrowdLevel(audio.muted ? 0 : 0.018);
    muteBtn.setAttribute("aria-pressed", audio.muted ? "true" : "false");
    muteBtn.textContent = audio.muted ? "Lyd av" : "Lyd på";
    muteBtn.setAttribute("aria-label", audio.muted ? "Slå på lyd" : "Slå av lyd");
  });

  window.addEventListener("resize", resize);
  window.addEventListener("orientationchange", function () { setTimeout(resize, 80); });
  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", function () { setTimeout(resize, 40); });
  }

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
        family: state.family,
        role: state.role,
        goals: state.goals,
        points: state.points,
        kicks: state.kicks,
        streak: state.streak,
        saves: state.saves,
        charge: state.charge,
        superReady: state.superReady,
        lastResult: state.lastResult,
        lastComment: state.lastComment,
        lastSaveKind: state.lastSaveKind,
        rank: state.rank,
        overlay: state.overlay,
        bestFive: store.bestFive,
        bestStreak: store.bestStreak,
        bestKeeper: store.bestKeeper,
        bestShootout: store.bestShootout,
        ballFlying: !!ball.flying,
        shootout: {
          round: shootout.round,
          sudden: shootout.sudden,
          you: shootout.you,
          them: shootout.them,
          yourKicks: shootout.yourKicks,
          theirKicks: shootout.theirKicks,
          turn: shootout.turn
        },
        pendingShot: pendingShot ? {
          aimX: pendingShot.aimX,
          aimY: pendingShot.aimY,
          tellX: pendingShot.tellX,
          tellY: pendingShot.tellY
        } : null,
        keeper: {
          x: keeper.x,
          y: keeper.y,
          committed: !!keeper.committed,
          dive: keeper.dive,
          reach: keeper.reach
        }
      };
    },
    start: startMode,
    shoot: shootProgrammatic,
    dive: diveProgrammatic,
    fire: function () { fireRivalShot(); return state.phase === "flight"; },
    setTest: function (opts) {
      test.keeper = opts && opts.keeper ? opts.keeper : null;
      test.shot = opts && opts.shot ? opts.shot : null;
      test.freezeTell = !!(opts && opts.freezeTell);
    },
    getLayout: function () { return { W: W, H: H, goal: layout.goal, spot: layout.spot }; }
  };

  resize();
  updateHud();
  showOverlay("menu");
  requestAnimationFrame(loop);
})();
