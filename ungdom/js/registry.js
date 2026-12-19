/**
 * Modulregister.
 *
 * Ny modul:
 * 1. Lag en fil i ../modules/ (se README.md).
 * 2. Importer den her og legg den i `raw`.
 *
 * Spilleren og oversikten leser bare `modules`. De skal ikke endres
 * for et nytt tema som bruker stegene, øvelsene og den valgfrie introfilmen
 * som allerede finnes.
 */
import angst from "../modules/angst.js";
import depresjon from "../modules/depresjon.js";
import traume from "../modules/traume.js";
import utbrenthet from "../modules/utbrenthet.js";

const raw = [angst, depresjon, traume, utbrenthet];

/** Relative path only, so GitHub Pages can serve the file from ungdom/. */
function safeVideoSrc(value) {
  const src = String(value || "").trim();
  if (!/^\.\/videos\/[a-z0-9-]+\.mp4$/.test(src)) return "";
  return src;
}

function normalizeVideo(video) {
  if (!video || typeof video !== "object") return null;
  const src = safeVideoSrc(video.src);
  if (!src) return null;
  const title = typeof video.title === "string" ? video.title.trim().slice(0, 120) : "";
  const duration = typeof video.duration === "string" ? video.duration.trim().slice(0, 24) : "";
  return { src, title, duration };
}

function validModule(mod) {
  if (!mod || typeof mod !== "object") return false;
  if (typeof mod.id !== "string" || !/^[a-z0-9-]{1,40}$/.test(mod.id)) return false;
  if (typeof mod.title !== "string" || mod.title.trim() === "") return false;
  if (!Array.isArray(mod.steps) || mod.steps.length === 0) return false;
  const seen = new Set();
  for (const step of mod.steps) {
    if (!step || typeof step.id !== "string" || !/^[a-z0-9-]{1,40}$/.test(step.id)) return false;
    if (typeof step.title !== "string" || step.title.trim() === "") return false;
    if (seen.has(step.id)) return false;
    seen.add(step.id);
  }
  return true;
}

function prepareModule(mod) {
  if (!mod.video) return mod;
  const video = normalizeVideo(mod.video);
  if (!video) {
    console.warn("Ugyldig video i modul:", mod.id);
    const copy = { ...mod };
    delete copy.video;
    return copy;
  }
  return { ...mod, video };
}

const skipped = [];
const kept = [];
const ids = new Set();

for (const mod of raw) {
  if (!validModule(mod) || ids.has(mod.id)) {
    skipped.push(mod && mod.id ? String(mod.id) : "(ukjent)");
    continue;
  }
  ids.add(mod.id);
  kept.push(prepareModule(mod));
}

if (skipped.length) {
  console.warn("Moduler som ikke ble vist:", skipped.join(", "));
}

export const modules = kept;

export function findModule(id) {
  return modules.find((mod) => mod.id === id) || null;
}
