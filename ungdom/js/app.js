import { modules, findModule } from "./registry.js";
import { storage } from "./storage.js";
import { renderPlayer } from "./player.js";
import { esc, iconSvg, accentStyle, reducedMotion } from "./util.js";

const HOME_TITLE = "For ungdom — når det kjennes mye";
const overview = document.getElementById("overview");
const player = document.getElementById("player");
const cards = document.getElementById("cards");
const progressLine = document.getElementById("progress-line");
const routeNote = document.getElementById("route-note");
const helpDialog = document.getElementById("help-dialog");
const helpButton = document.getElementById("help-open");
const helpTitle = document.getElementById("help-title");
const themeButton = document.getElementById("theme-toggle");
const themeMeta = document.getElementById("theme-color");

let cleanup = () => {};
let booted = false;
let lastFocus = null;

function isDark() {
  const theme = document.documentElement.getAttribute("data-theme");
  if (theme === "dark") return true;
  if (theme === "light") return false;
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

function applyTheme(theme) {
  if (theme === "light" || theme === "dark") document.documentElement.setAttribute("data-theme", theme);
  else document.documentElement.removeAttribute("data-theme");
  const dark = isDark();
  if (themeMeta) themeMeta.setAttribute("content", dark ? "#141311" : "#f3eee6");
  if (themeButton) themeButton.setAttribute("aria-label", dark ? "Bytt til lyst utseende" : "Bytt til mørkt utseende");
}

function parseHash() {
  let path = location.hash.replace(/^#/, "");
  try {
    path = decodeURIComponent(path);
  } catch {
    /* keep raw */
  }
  const parts = path.split("/").filter(Boolean);
  if (!parts.length) return { name: "home" };
  const mod = findModule(parts[0]);
  if (!mod) return { name: "missing" };
  let step = parts.length > 1 ? Number(parts[1]) : storage.getModule(mod.id).step || 0;
  if (!Number.isFinite(step)) step = 0;
  step = Math.max(0, Math.min(mod.steps.length - 1, Math.floor(step)));
  return { name: "module", mod, step };
}

function cardMarkup(mod) {
  const state = storage.getModule(mod.id);
  const total = mod.steps.length;
  const minutes = Number(mod.minutes);
  const time = Number.isFinite(minutes) ? `${total} steg · ca. ${minutes} min` : `${total} steg`;
  let label = "Start";
  let detail = time;
  let pct = 0;
  let href = `#/${mod.id}/0`;
  if (state.done) {
    label = "Les igjen";
    detail = "Fullført";
    pct = 100;
  } else if (state.started) {
    label = "Fortsett";
    detail = `Steg ${state.step + 1} av ${total}`;
    pct = Math.round(((state.step + 1) / total) * 100);
    href = `#/${mod.id}/${state.step}`;
  }
  return `
    <a class="card" href="${href}" style="${accentStyle(mod)}">
      <span class="card-icon">${iconSvg(mod.icon)}</span>
      ${mod.kicker ? `<p class="kicker">${esc(mod.kicker)}</p>` : ""}
      <h3>${esc(mod.title)}</h3>
      ${mod.blurb ? `<p class="blurb">${esc(mod.blurb)}</p>` : ""}
      <span class="card-meta">
        <span class="meter" aria-hidden="true"><span style="width:${pct}%"></span></span>
        <span class="card-status"><span>${esc(detail)}</span><span class="card-go">${esc(label)}</span></span>
      </span>
    </a>`;
}

function renderOverview() {
  const done = modules.filter((mod) => storage.getModule(mod.id).done).length;
  if (!modules.length) {
    cards.innerHTML = `<p class="fallback">Ingen moduler er lagt inn ennå.</p>`;
  } else {
    cards.innerHTML = modules.map(cardMarkup).join("");
  }
  if (done === 0) progressLine.textContent = "Ingen fullført ennå. Start med den som kaller mest på deg.";
  else if (done === modules.length) progressLine.textContent = "Alle er fullført. Du kan ta dem om igjen når du trenger det.";
  else progressLine.textContent = `${done} av ${modules.length} fullført.`;
}

function scrollTop() {
  window.scrollTo({ top: 0, behavior: reducedMotion() ? "auto" : "smooth" });
}

function showHome(moveFocus) {
  cleanup();
  cleanup = () => {};
  player.hidden = true;
  player.innerHTML = "";
  overview.hidden = false;
  renderOverview();
  document.title = HOME_TITLE;
  if (moveFocus) {
    progressLine.setAttribute("tabindex", "-1");
    progressLine.focus({ preventScroll: true });
    scrollTop();
  }
}

function showModule(mod, index, moveFocus) {
  cleanup();
  const saved = storage.markStep(mod.id, index, { done: mod.steps[index]?.type === "done" });
  overview.hidden = true;
  player.hidden = false;
  document.title = `${mod.title} — For ungdom`;
  cleanup = renderPlayer(player, {
    module: mod,
    index,
    modules,
    storage,
    saved,
    onStep(next) {
      const url = `#/${mod.id}/${next}`;
      if (location.hash !== url) history.replaceState(null, "", url);
      showModule(mod, next, true);
    },
    onHome() {
      if (location.hash === "#/" || location.hash === "#" || location.hash === "") showHome(true);
      else location.hash = "#/";
    },
    onRestart() {
      const url = `#/${mod.id}/0`;
      history.replaceState(null, "", url);
      showModule(mod, 0, true);
    },
  });
  if (moveFocus) {
    const title = document.getElementById("step-title");
    if (title) title.focus({ preventScroll: true });
    scrollTop();
  }
}

function renderFromHash(moveFocus) {
  closeHelp();
  const route = parseHash();
  routeNote.hidden = route.name !== "missing";
  if (route.name === "missing") routeNote.textContent = "Fant ikke den modulen. Velg en under.";
  if (route.name === "module") {
    const canonical = `#/${route.mod.id}/${route.step}`;
    if (location.hash !== canonical) history.replaceState(null, "", canonical);
    showModule(route.mod, route.step, moveFocus);
    return;
  }
  showHome(moveFocus && booted);
  booted = true;
}

function focusables(root) {
  return [...root.querySelectorAll('a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])')].filter((el) => {
    if (el.closest("[hidden]")) return false;
    return !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length);
  });
}

function setBehindInert(on) {
  document.querySelector(".skip")?.toggleAttribute("inert", on);
  document.querySelector(".site-header")?.toggleAttribute("inert", on);
  document.querySelector("main")?.toggleAttribute("inert", on);
  document.querySelector(".site-footer")?.toggleAttribute("inert", on);
}

function helpOpen() {
  return helpDialog && !helpDialog.hidden;
}

function onHelpKey(event) {
  if (event.key === "Escape") {
    event.preventDefault();
    closeHelp();
    return;
  }
  if (event.key !== "Tab") return;
  const items = focusables(helpDialog);
  if (!items.length) return;
  const first = items[0];
  const last = items[items.length - 1];
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

function openHelp() {
  if (helpOpen()) return;
  player.querySelectorAll("video").forEach((video) => {
    try {
      video.pause();
    } catch {
      /* ignore */
    }
  });
  lastFocus = document.activeElement;
  helpDialog.hidden = false;
  document.body.classList.add("modal-open");
  setBehindInert(true);
  helpButton.setAttribute("aria-expanded", "true");
  document.addEventListener("keydown", onHelpKey);
  helpTitle.focus({ preventScroll: true });
}

function closeHelp() {
  if (!helpDialog || helpDialog.hidden) return;
  helpDialog.hidden = true;
  document.body.classList.remove("modal-open");
  setBehindInert(false);
  helpButton.setAttribute("aria-expanded", "false");
  document.removeEventListener("keydown", onHelpKey);
  const back = lastFocus && document.contains(lastFocus) ? lastFocus : helpButton;
  if (back && !helpDialog.contains(back)) back.focus();
}

function onArrow(event) {
  if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
  if (event.altKey || event.metaKey || event.ctrlKey) return;
  if (helpOpen()) return;
  const target = event.target;
  if (target && (target.closest("input, textarea, select, video") || target.isContentEditable)) return;
  const button = document.getElementById(event.key === "ArrowRight" ? "next" : "prev");
  if (!button || button.disabled || button.closest("[hidden]")) return;
  event.preventDefault();
  button.click();
}

function bindChrome() {
  helpButton.addEventListener("click", openHelp);
  document.getElementById("help-close").addEventListener("click", closeHelp);
  helpDialog.addEventListener("click", (event) => {
    if (event.target === helpDialog) closeHelp();
  });

  themeButton.addEventListener("click", () => {
    const next = isDark() ? "light" : "dark";
    storage.setTheme(next);
    applyTheme(next);
  });
  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
    if (!storage.getTheme()) applyTheme(null);
  });

  const confirm = document.getElementById("wipe-confirm");
  const done = document.getElementById("wipe-done");
  document.getElementById("wipe").addEventListener("click", () => {
    done.hidden = true;
    confirm.hidden = false;
    document.getElementById("wipe-yes").focus();
  });
  document.getElementById("wipe-no").addEventListener("click", () => {
    confirm.hidden = true;
    document.getElementById("wipe").focus();
  });
  document.getElementById("wipe-yes").addEventListener("click", () => {
    const ok = storage.wipeContent();
    confirm.hidden = true;
    done.hidden = false;
    done.textContent = ok
      ? "Slettet på denne enheten."
      : "Klarte ikke slette. Nettleseren kan ha blokkert lagring.";
    if (location.hash && location.hash !== "#" && location.hash !== "#/") location.hash = "#/";
    else renderFromHash(false);
  });

  document.addEventListener("keydown", onArrow);
  window.addEventListener("hashchange", () => renderFromHash(true));
}

applyTheme(storage.getTheme());
bindChrome();
renderFromHash(false);
booted = true;
