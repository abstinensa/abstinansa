/** Renders one module step. Knows step types, not which modules exist. */
import { esc, asArray, paragraphs, answerKey, iconSvg, accentStyle, reveal } from "./util.js";
import { mountExercise } from "./exercises.js";

function list(items, className) {
  const rows = asArray(items).filter((item) => typeof item === "string" && item.trim() !== "");
  if (!rows.length) return "";
  return `<ul class="${className}">${rows.map((item) => `<li>${esc(item)}</li>`).join("")}</ul>`;
}

function bands(items) {
  const rows = asArray(items).filter((band) => band && band.label && band.text);
  if (!rows.length) return "";
  return `<ol class="bands">${rows
    .map(
      (band) =>
        `<li class="band-row${band.here ? " is-here" : ""}"><span class="band-label">${esc(band.label)}</span><span>${esc(band.text)}</span></li>`
    )
    .join("")}</ol>`;
}

function note(step) {
  return step.note ? `<p class="note">${esc(step.note)}</p>` : "";
}

function echoBlock(module, step, storage) {
  if (!step.echo) return "";
  const value = storage.getAnswer(answerKey(module.id, step.echo));
  const prefix = step.echoPrefix || "Du skrev";
  if (typeof value === "string" && value.trim()) {
    return `<blockquote class="echo"><p class="echo-label">${esc(prefix)}</p><p class="echo-body">${esc(value.trim())}</p></blockquote>`;
  }
  if (value && typeof value === "object" && typeof value.label === "string" && value.label.trim()) {
    return `<blockquote class="echo"><p class="echo-label">${esc(prefix)}</p><p class="echo-body">${esc(value.label.trim())}</p></blockquote>`;
  }
  if (typeof value === "number") {
    return `<blockquote class="echo"><p class="echo-label">${esc(prefix)}</p><p class="echo-body">${esc(String(value))} prosent</p></blockquote>`;
  }
  return "";
}

function suggestNext(modules, currentId, storage) {
  const rest = modules.filter((mod) => mod.id !== currentId);
  return rest.find((mod) => !storage.getModule(mod.id).done) || rest[0] || null;
}

function introFilm(module) {
  const video = module && module.video;
  if (!video || !video.src) return "";
  const duration = video.duration ? ` (${video.duration})` : "";
  const label = `Se kort introfilm${duration}`;
  const title = video.title || label;
  return `
      <figure class="intro-film">
        <figcaption class="intro-film-label">${esc(label)}</figcaption>
        <div class="intro-film-frame">
          <video class="intro-film-player" controls playsinline preload="metadata" src="${esc(video.src)}" title="${esc(title)}" aria-label="${esc(title)}">
            Nettleseren din kan ikke spille av denne filmen.
          </video>
        </div>
      </figure>`;
}

/** Pause and drop the media source so a later visit can load the same file again. */
function releaseVideos(root) {
  if (!root) return;
  root.querySelectorAll("video").forEach((video) => {
    try {
      video.pause();
      video.removeAttribute("src");
      video.load();
    } catch {
      /* ignore */
    }
  });
}

function stepBody(module, step, storage, modules) {
  if (step.type === "checkin") {
    const selected = new Set(asArray(storage.getAnswer(answerKey(module.id, step.id))));
    const options = asArray(step.options).filter((option) => option && option.id && option.label);
    const chosen = options.filter((option) => selected.has(option.id));
    return `
      ${paragraphs(step.paragraphs)}
      <p class="prompt">${esc(step.prompt || "Trykk på det som stemmer.")}</p>
      <div class="chips" role="group" aria-label="${esc(step.title)}">
        ${options
          .map(
            (option) =>
              `<button type="button" class="chip" data-option="${esc(option.id)}" aria-pressed="${selected.has(option.id) ? "true" : "false"}">${esc(option.label)}</button>`
          )
          .join("")}
      </div>
      <div class="feedback" id="checkin-feedback" aria-live="polite">${chosen.map((option) => `<p>${esc(option.feedback || "")}</p>`).join("")}</div>
      ${note(step)}`;
  }

  if (step.type === "exercise") {
    return `
      ${paragraphs(step.paragraphs)}
      <div id="exercise-root"></div>
      ${note(step)}
      <p class="fine">Du kan gå videre når du vil. Du trenger ikke bli ferdig.</p>`;
  }

  if (step.type === "reflect") {
    const saved = storage.getAnswer(answerKey(module.id, step.id));
    const text = typeof saved === "string" ? saved : "";
    return `
      ${paragraphs(step.paragraphs)}
      <label class="reflect" for="reflect-input">${esc(step.prompt || step.title)}</label>
      <textarea id="reflect-input" maxlength="2000" rows="5" autocomplete="off" autocapitalize="sentences" spellcheck="true" placeholder="${esc(step.placeholder || "")}">${esc(text)}</textarea>
      <p class="fine" id="reflect-status" aria-live="polite">${esc(step.hint || "Valgfritt. Lagres bare på denne enheten.")}</p>`;
  }

  if (step.type === "done") {
    const next = suggestNext(modules, module.id, storage);
    const nextDone = next ? storage.getModule(next.id).done : false;
    const nextLabel = next ? (nextDone ? `Se ${next.title} igjen` : `Gå til ${next.title}`) : "";
    return `
      ${paragraphs(step.paragraphs)}
      <div class="action">
        <p class="action-label">${esc(step.actionTitle || "Ett lite steg i dag")}</p>
        <p>${esc(step.action || "")}</p>
      </div>
      ${echoBlock(module, step, storage)}
      ${list(step.keep, "keep")}
      <div class="done-actions">
        <button type="button" class="btn btn-ghost" id="restart">Ta modulen på nytt</button>
        ${next ? `<a class="btn btn-primary" href="#/${esc(next.id)}/0">${esc(nextLabel)}</a>` : ""}
      </div>
      <p class="fine">Fremdrift og notater ligger i nettleseren på denne enheten.</p>`;
  }

  if (step.type === "text" || step.paragraphs || step.points || step.bands) {
    return `${paragraphs(step.paragraphs)}${list(step.points, "points")}${bands(step.bands)}${note(step)}`;
  }

  return `<p class="fallback">Dette steget kunne ikke vises. Du kan gå videre.</p>${note(step)}`;
}

export function renderPlayer(root, ctx) {
  const { module, index, modules, storage, saved, onStep, onHome, onRestart } = ctx;
  const steps = module.steps;
  const step = steps[index];
  const last = index === steps.length - 1;
  const pct = Math.round(((index + 1) / steps.length) * 100);

  root.innerHTML = `
    <div class="player" style="${accentStyle(module)}">
      <div class="player-top">
        <a class="back-link" href="#/">Oversikt</a>
        <p class="player-kicker">${esc(module.title)} · steg ${index + 1} av ${steps.length}</p>
      </div>
      <div class="progress" role="progressbar" aria-valuemin="1" aria-valuemax="${steps.length}" aria-valuenow="${index + 1}" aria-valuetext="Steg ${index + 1} av ${steps.length}">
        <span style="width:${pct}%"></span>
      </div>
      ${saved === false ? `<p class="note">Klarte ikke lagre fremdriften på denne enheten. Du kan likevel lese videre.</p>` : ""}
      ${index === 0 ? introFilm(module) : ""}
      <article class="step" data-type="${esc(step.type || "text")}" data-step-id="${esc(step.id)}">
        <div class="step-icon">${iconSvg(module.icon)}</div>
        <h2 id="step-title" tabindex="-1">${esc(step.title)}</h2>
        ${stepBody(module, step, storage, modules)}
      </article>
      <p class="keys">Piltaster blar mellom steg.</p>
      <div class="nav">
        <button type="button" class="btn btn-ghost" id="prev"${index === 0 ? " disabled" : ""}>Tilbake</button>
        <button type="button" class="btn btn-primary" id="next">${last ? "Til oversikten" : "Neste"}</button>
      </div>
    </div>`;

  const cleanups = [];

  if (step.type === "checkin") {
    const options = asArray(step.options).filter((option) => option && option.id);
    const key = answerKey(module.id, step.id);
    const selected = new Set(asArray(storage.getAnswer(key)));
    const feedback = root.querySelector("#checkin-feedback");
    root.querySelectorAll(".chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        const id = chip.getAttribute("data-option");
        if (selected.has(id)) selected.delete(id);
        else selected.add(id);
        chip.setAttribute("aria-pressed", selected.has(id) ? "true" : "false");
        const ok = storage.setAnswer(key, [...selected]);
        const chosen = options.filter((option) => selected.has(option.id));
        feedback.innerHTML = chosen.map((option) => `<p>${esc(option.feedback || "")}</p>`).join("");
        if (!ok) feedback.insertAdjacentHTML("beforeend", `<p>Klarte ikke lagre valget på denne enheten.</p>`);
        reveal(feedback);
      });
    });
  }

  if (step.type === "exercise") {
    const mount = root.querySelector("#exercise-root");
    const key = answerKey(module.id, step.id);
    const stop = mountExercise(mount, step, {
      read: () => storage.getAnswer(key),
      write: (value) => storage.setAnswer(key, value),
    });
    cleanups.push(stop);
  }

  if (step.type === "reflect") {
    const field = root.querySelector("#reflect-input");
    const status = root.querySelector("#reflect-status");
    const hint = step.hint || "Valgfritt. Lagres bare på denne enheten.";
    const key = answerKey(module.id, step.id);
    let timer = 0;
    let dead = false;
    const flush = () => {
      clearTimeout(timer);
      const ok = storage.setAnswer(key, field.value.slice(0, 2000));
      if (dead) return;
      status.textContent = ok
        ? field.value.trim()
          ? "Lagret på denne enheten."
          : hint
        : "Klarte ikke lagre. Teksten blir borte hvis du forlater siden.";
    };
    field.addEventListener("input", () => {
      clearTimeout(timer);
      timer = setTimeout(flush, 200);
    });
    cleanups.push(() => {
      dead = true;
      flush();
    });
  }

  root.querySelector("#prev").addEventListener("click", () => {
    if (index > 0) onStep(index - 1);
  });
  root.querySelector("#next").addEventListener("click", () => {
    if (last) onHome();
    else onStep(index + 1);
  });
  const restart = root.querySelector("#restart");
  if (restart) restart.addEventListener("click", onRestart);

  const intro = root.querySelector("video.intro-film-player");
  if (intro) {
    try {
      intro.load();
    } catch {
      /* ignore */
    }
  }

  return () => {
    releaseVideos(root);
    cleanups.forEach((fn) => fn());
  };
}
