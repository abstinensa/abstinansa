/**
 * Innebygde øvelser. En ny modul kan bruke disse uten å endre spilleren:
 * breathe, ground, flip, battery, pause, pick.
 * En helt ny øvelsestype legges til i `kinds` under.
 */
import { esc, asArray, reducedMotion, clamp, reveal } from "./util.js";

function num(value, fallback, max) {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return fallback;
  return Math.min(n, max);
}

function breathe(container, step) {
  const cfg = step.config || {};
  const phases = [
    { label: "Pust inn", seconds: num(cfg.inhale, 4, 20), from: 0.68, to: 1 },
    { label: "Hold", seconds: num(cfg.hold, 4, 20), from: 1, to: 1 },
    { label: "Pust ut", seconds: num(cfg.exhale, 6, 20), from: 1, to: 0.68 },
  ];
  const total = num(cfg.cycles, 3, 8);
  const reduce = reducedMotion();
  const pattern = phases.map((phase) => phase.seconds).join("–");

  container.innerHTML = `
    <div class="breath" data-exercise="breathe">
      <div class="breath-orb" style="--s:0.68">
        <p class="breath-count" aria-hidden="true">${phases[0].seconds}</p>
      </div>
      <p class="breath-label" aria-live="polite">Klar når du er</p>
      <p class="breath-meta">${total} runder · ${esc(pattern)} sekunder</p>
      <div class="exercise-actions">
        <button type="button" class="btn btn-primary" data-start>Start</button>
      </div>
    </div>`;

  const orb = container.querySelector(".breath-orb");
  const count = container.querySelector(".breath-count");
  const label = container.querySelector(".breath-label");
  const meta = container.querySelector(".breath-meta");
  const button = container.querySelector("[data-start]");

  let state = "idle";
  let raf = 0;
  let cycle = 0;
  let phaseIndex = 0;
  let phaseStart = 0;
  let carried = 0;

  function phase() {
    return phases[phaseIndex];
  }

  function showScale(scale) {
    if (!reduce) orb.style.setProperty("--s", String(scale));
  }

  function announce() {
    label.textContent = phase().label;
  }

  function frame(now) {
    if (state !== "running") return;
    const current = phase();
    const elapsed = (now - phaseStart) / 1000;
    const t = Math.min(1, elapsed / current.seconds);
    showScale(current.from + (current.to - current.from) * t);
    count.textContent = String(Math.max(1, Math.ceil(current.seconds - elapsed)));
    if (elapsed >= current.seconds) {
      phaseIndex += 1;
      if (phaseIndex >= phases.length) {
        phaseIndex = 0;
        cycle += 1;
        if (cycle >= total) {
          finish();
          return;
        }
      }
      phaseStart = now;
      announce();
      meta.textContent = `Runde ${cycle + 1} av ${total}`;
    }
    raf = requestAnimationFrame(frame);
  }

  function start() {
    state = "running";
    phaseStart = performance.now() - carried;
    carried = 0;
    button.textContent = "Pause";
    announce();
    meta.textContent = `Runde ${cycle + 1} av ${total}`;
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(frame);
  }

  function pause() {
    if (state !== "running") return;
    state = "paused";
    carried = performance.now() - phaseStart;
    cancelAnimationFrame(raf);
    button.textContent = "Fortsett";
    label.textContent = "Pause";
  }

  function finish() {
    state = "done";
    cancelAnimationFrame(raf);
    count.textContent = "✓";
    label.textContent = "Ferdig. Pust vanlig videre.";
    meta.textContent = "Du kan gå videre, eller ta en runde til.";
    showScale(0.84);
    button.textContent = "Ta en runde til";
  }

  function resetAndStart() {
    cycle = 0;
    phaseIndex = 0;
    carried = 0;
    count.textContent = String(phases[0].seconds);
    showScale(0.68);
    start();
  }

  function onClick() {
    if (state === "idle" || state === "paused") start();
    else if (state === "running") pause();
    else resetAndStart();
  }

  function onHide() {
    if (document.hidden) pause();
  }

  button.addEventListener("click", onClick);
  document.addEventListener("visibilitychange", onHide);

  return () => {
    cancelAnimationFrame(raf);
    button.removeEventListener("click", onClick);
    document.removeEventListener("visibilitychange", onHide);
  };
}

function ground(container, step, persist) {
  const senses = asArray(step.config && step.config.senses).filter((sense) => sense && sense.title);
  const list = senses.length
    ? senses.map((sense) => ({
        n: clamp(num(sense.n, 1, 8), 1, 8),
        title: String(sense.title),
        hint: String(sense.hint || ""),
      }))
    : [
        { n: 5, title: "Se", hint: "Fem ting du kan se rundt deg." },
        { n: 4, title: "Kjenne", hint: "Fire ting du kan kjenne mot huden." },
        { n: 3, title: "Høre", hint: "Tre lyder, nært eller langt unna." },
        { n: 2, title: "Lukte", hint: "To lukter, eller to lukter du liker." },
        { n: 1, title: "Smake", hint: "Én smak. En slurk vann teller." },
      ];

  const saved = persist.read();
  let index = saved && Number.isFinite(saved.index) ? clamp(saved.index, 0, list.length - 1) : 0;
  let counts = list.map((_, i) => (saved && Array.isArray(saved.counts) ? clamp(Number(saved.counts[i]) || 0, 0, list[i].n) : 0));
  let timer = 0;

  container.innerHTML = `
    <div class="ground" data-exercise="ground">
      <p class="sense-count"></p>
      <p class="sense-title"></p>
      <p class="sense-hint" aria-live="polite"></p>
      <div class="dots"></div>
      <div class="exercise-actions">
        <button type="button" class="btn btn-ghost" data-prev>Forrige sans</button>
        <button type="button" class="btn btn-primary" data-next>Neste sans</button>
      </div>
      <p class="ground-msg" aria-live="polite"></p>
    </div>`;

  const countEl = container.querySelector(".sense-count");
  const titleEl = container.querySelector(".sense-title");
  const hintEl = container.querySelector(".sense-hint");
  const dotsEl = container.querySelector(".dots");
  const prev = container.querySelector("[data-prev]");
  const next = container.querySelector("[data-next]");
  const msg = container.querySelector(".ground-msg");

  function save() {
    persist.write({ index, counts });
  }

  function allDone() {
    return list.every((sense, i) => counts[i] >= sense.n);
  }

  function paint(focusFirst) {
    const sense = list[index];
    countEl.textContent = `Sans ${index + 1} av ${list.length}`;
    titleEl.textContent = `${sense.n} · ${sense.title}`;
    hintEl.textContent = sense.hint;
    dotsEl.innerHTML = "";
    dotsEl.setAttribute("role", "group");
    dotsEl.setAttribute("aria-label", `${sense.n} ting: ${sense.title}`);
    for (let i = 0; i < sense.n; i += 1) {
      const dot = document.createElement("button");
      dot.type = "button";
      dot.className = "dot";
      dot.setAttribute("aria-pressed", i < counts[index] ? "true" : "false");
      dot.setAttribute("aria-label", `Ting ${i + 1} av ${sense.n}`);
      dot.addEventListener("click", () => toggleDot(i));
      dotsEl.append(dot);
    }
    prev.disabled = index === 0;
    next.hidden = index === list.length - 1;
    msg.textContent = allDone()
      ? "Du er her. Dette rommet, denne kroppen, akkurat nå."
      : "";
    if (focusFirst) {
      const first = dotsEl.querySelector("button");
      if (first) first.focus();
    }
  }

  function toggleDot(i) {
    const sense = list[index];
    const dots = [...dotsEl.querySelectorAll(".dot")];
    const wasFull = counts[index] >= sense.n;
    const on = dots[i].getAttribute("aria-pressed") === "true";
    dots[i].setAttribute("aria-pressed", on ? "false" : "true");
    counts[index] = dots.filter((dot) => dot.getAttribute("aria-pressed") === "true").length;
    save();
    const nowFull = counts[index] >= sense.n;
    msg.textContent = allDone() ? "Du er her. Dette rommet, denne kroppen, akkurat nå." : "";
    clearTimeout(timer);
    if (!wasFull && nowFull && index < list.length - 1) {
      timer = setTimeout(() => {
        index += 1;
        save();
        paint(true);
      }, reducedMotion() ? 0 : 420);
    }
  }

  prev.addEventListener("click", () => {
    clearTimeout(timer);
    if (index === 0) return;
    index -= 1;
    save();
    paint(false);
  });
  next.addEventListener("click", () => {
    clearTimeout(timer);
    if (index >= list.length - 1) return;
    index += 1;
    save();
    paint(false);
  });

  paint(false);
  return () => clearTimeout(timer);
}

function flip(container, step) {
  const cards = asArray(step.config && step.config.cards).filter((card) => card && card.front && card.back);
  if (!cards.length) {
    container.innerHTML = `<p class="fallback">Kortene mangler i denne modulen. Du kan gå videre.</p>`;
    return () => {};
  }
  const reduce = reducedMotion();
  container.innerHTML = `<ul class="flips" data-exercise="flip"></ul>`;
  const list = container.querySelector(".flips");
  const timers = [];

  cards.forEach((card, index) => {
    const item = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.className = "flipcard";
    button.dataset.flipped = "false";
    const tag = document.createElement("span");
    tag.className = "flip-tag";
    tag.textContent = card.frontLabel || "Tankefelle";
    const text = document.createElement("span");
    text.className = "flip-text";
    text.textContent = card.front;
    const hint = document.createElement("span");
    hint.className = "flip-hint";
    hint.textContent = "Trykk for å snu";
    button.append(tag, text, hint);
    button.addEventListener("click", () => {
      const showBack = button.dataset.flipped !== "true";
      const swap = () => {
        button.dataset.flipped = showBack ? "true" : "false";
        tag.textContent = showBack ? card.backLabel || "En snillere tanke" : card.frontLabel || "Tankefelle";
        text.textContent = showBack ? card.back : card.front;
        hint.textContent = showBack ? "Trykk for å snu tilbake" : "Trykk for å snu";
        button.classList.remove("is-turning");
      };
      clearTimeout(timers[index]);
      if (reduce) {
        swap();
        return;
      }
      button.classList.add("is-turning");
      timers[index] = setTimeout(swap, 160);
    });
    item.append(button);
    list.append(item);
  });

  return () => timers.forEach((id) => clearTimeout(id));
}

function battery(container, step, persist) {
  const cfg = step.config || {};
  const bands = asArray(cfg.bands)
    .filter((band) => band && band.text)
    .map((band) => ({
      max: clamp(Number(band.max) || 100, 0, 100),
      title: String(band.title || ""),
      text: String(band.text),
    }))
    .sort((a, b) => a.max - b.max);
  const saved = persist.read();
  const hasSaved = typeof saved === "number";
  let value = hasSaved ? clamp(saved, 0, 100) : 50;

  container.innerHTML = `
    <div class="battery ${hasSaved ? "" : "is-unset"}" data-exercise="battery">
      <div class="battery-visual" aria-hidden="true">
        <div class="battery-shell"><div class="battery-fill"></div></div>
        <div class="battery-cap"></div>
      </div>
      <p class="battery-readout" aria-hidden="true"><span data-pct>${value}</span> %</p>
      <label class="battery-label">
        <span class="sr">${esc(cfg.label || "Hvor fullt er batteriet, fra 0 til 100")}</span>
        <input type="range" min="0" max="100" value="${value}" />
      </label>
      <div class="band" aria-live="polite"></div>
    </div>`;

  const root = container.querySelector(".battery");
  const fill = container.querySelector(".battery-fill");
  const pct = container.querySelector("[data-pct]");
  const input = container.querySelector("input");
  const band = container.querySelector(".band");

  function describe(next) {
    const match = bands.find((item) => next <= item.max) || bands[bands.length - 1];
    if (!match) {
      band.textContent = "";
      return;
    }
    band.innerHTML = `${match.title ? `<p class="band-title">${esc(match.title)}</p>` : ""}<p>${esc(match.text)}</p>`;
  }

  function paint(next, announce) {
    value = next;
    fill.style.width = `${value}%`;
    pct.textContent = String(value);
    input.setAttribute("aria-valuetext", `Batteriet er på ${value} prosent`);
    if (announce) describe(value);
  }

  input.addEventListener("input", () => {
    root.classList.remove("is-unset");
    const next = Number(input.value);
    persist.write(next);
    paint(next, true);
    reveal(band);
  });

  paint(value, hasSaved);
  if (!hasSaved) band.textContent = "Dra i linjen. Tallet lagres bare på denne enheten.";
  return () => {};
}

function pause(container, step) {
  const cfg = step.config || {};
  const seconds = num(cfg.seconds, 90, 300);
  const phases = asArray(cfg.phases)
    .filter((phase) => phase && phase.label)
    .map((phase) => ({ at: Math.max(0, Number(phase.at) || 0), label: String(phase.label) }))
    .sort((a, b) => a.at - b.at);
  const script = phases.length ? phases : [{ at: 0, label: "Bli her et øyeblikk. Du trenger ikke gjøre det perfekt." }];
  const reduce = reducedMotion();

  container.innerHTML = `
    <div class="pause" data-exercise="pause">
      <div class="timer-ring" style="--p:0" aria-hidden="true"><span data-clock>1:30</span></div>
      <p class="breath-label" aria-live="polite">Klar når du er</p>
      <ol class="pause-script"></ol>
      <div class="exercise-actions">
        <button type="button" class="btn btn-primary" data-start>Start pausen</button>
        <button type="button" class="btn btn-ghost" data-stop hidden>Avslutt</button>
      </div>
    </div>`;

  const ring = container.querySelector(".timer-ring");
  const clock = container.querySelector("[data-clock]");
  const label = container.querySelector(".breath-label");
  const list = container.querySelector(".pause-script");
  const startBtn = container.querySelector("[data-start]");
  const stopBtn = container.querySelector("[data-stop]");

  script.forEach((phase) => {
    const item = document.createElement("li");
    item.textContent = phase.label;
    list.append(item);
  });

  let state = "idle";
  let raf = 0;
  let startedAt = 0;
  let carried = 0;
  let announced = -1;

  function format(total) {
    const whole = Math.max(0, Math.ceil(total));
    const minutes = Math.floor(whole / 60);
    const secs = whole % 60;
    return `${minutes}:${String(secs).padStart(2, "0")}`;
  }

  function phaseIndex(elapsed) {
    let current = 0;
    script.forEach((phase, index) => {
      if (elapsed >= phase.at) current = index;
    });
    return current;
  }

  function paint(elapsed, speak) {
    const remain = Math.max(0, seconds - elapsed);
    clock.textContent = format(remain);
    ring.style.setProperty("--p", String(Math.min(100, (elapsed / seconds) * 100)));
    const index = phaseIndex(elapsed);
    list.querySelectorAll("li").forEach((item, itemIndex) => {
      item.classList.toggle("is-current", itemIndex === index);
    });
    if (speak && index !== announced) {
      announced = index;
      label.textContent = script[index].label;
    }
  }

  function frame(now) {
    if (state !== "running") return;
    const elapsed = (now - startedAt) / 1000;
    if (elapsed >= seconds) {
      paint(seconds, true);
      finish("Ferdig. Du stoppet et øyeblikk.");
      return;
    }
    paint(elapsed, true);
    raf = requestAnimationFrame(frame);
  }

  function start() {
    state = "running";
    startedAt = performance.now() - carried * 1000;
    startBtn.textContent = "Pause";
    stopBtn.hidden = false;
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(frame);
  }

  function hold() {
    if (state !== "running") return;
    carried = (performance.now() - startedAt) / 1000;
    state = "paused";
    cancelAnimationFrame(raf);
    startBtn.textContent = "Fortsett";
    label.textContent = "Pause. Du kan bli her eller gå videre.";
  }

  function finish(text) {
    state = "done";
    cancelAnimationFrame(raf);
    label.textContent = text;
    startBtn.textContent = "Ta pausen på nytt";
    stopBtn.hidden = true;
    if (!reduce) ring.style.setProperty("--p", "100");
  }

  startBtn.addEventListener("click", () => {
    if (state === "idle" || state === "paused") start();
    else if (state === "running") hold();
    else {
      carried = 0;
      announced = -1;
      paint(0, false);
      label.textContent = script[0].label;
      start();
    }
  });
  stopBtn.addEventListener("click", () => finish("Du stoppet. Det teller også."));

  function onHide() {
    if (document.hidden) hold();
  }
  document.addEventListener("visibilitychange", onHide);
  paint(0, false);
  clock.textContent = format(seconds);

  return () => {
    cancelAnimationFrame(raf);
    document.removeEventListener("visibilitychange", onHide);
  };
}

function pick(container, step, persist) {
  const choices = asArray(step.config && step.config.choices).filter((choice) => choice && choice.id && choice.label);
  if (!choices.length) {
    container.innerHTML = `<p class="fallback">Valgene mangler i denne modulen. Du kan gå videre.</p>`;
    return () => {};
  }
  const saved = persist.read();
  container.innerHTML = `
    <div class="picks" data-exercise="pick" role="group" aria-label="Velg ett alternativ"></div>
    <div class="feedback" aria-live="polite"></div>`;
  const group = container.querySelector(".picks");
  const feedback = container.querySelector(".feedback");

  function show(choice) {
    feedback.innerHTML = choice ? `<p>${esc(choice.feedback || "")}</p>` : "";
  }

  choices.forEach((choice) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "pick";
    button.textContent = choice.label;
    const selected = saved && saved.id === choice.id;
    button.setAttribute("aria-pressed", selected ? "true" : "false");
    button.addEventListener("click", () => {
      group.querySelectorAll(".pick").forEach((other) => other.setAttribute("aria-pressed", "false"));
      button.setAttribute("aria-pressed", "true");
      persist.write({ id: String(choice.id), label: String(choice.label) });
      show(choice);
      reveal(feedback);
    });
    group.append(button);
    if (selected) show(choice);
  });

  return () => {};
}

const kinds = { breathe, ground, flip, battery, pause, pick };

export function mountExercise(container, step, persist) {
  const kind = step && step.exercise;
  const run = kinds[kind];
  if (!run) {
    container.innerHTML = `<p class="fallback">Denne øvelsen er ikke koblet til spilleren ennå. Du kan gå videre.</p>`;
    return () => {};
  }
  return run(container, step, persist) || (() => {});
}
