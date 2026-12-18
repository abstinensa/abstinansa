/**
 * Modulregister.
 *
 * Ny modul:
 * 1. Lag en fil i ../modules/ (se README.md).
 * 2. Importer den her og legg den i `raw`.
 *
 * Spilleren og oversikten leser bare `modules`. De skal ikke endres
 * for et nytt tema som bruker stegene og øvelsene som allerede finnes.
 */
import angst from "../modules/angst.js";
import depresjon from "../modules/depresjon.js";
import traume from "../modules/traume.js";
import utbrenthet from "../modules/utbrenthet.js";

const raw = [angst, depresjon, traume, utbrenthet];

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

const skipped = [];
const kept = [];
const ids = new Set();

for (const mod of raw) {
  if (!validModule(mod) || ids.has(mod.id)) {
    skipped.push(mod && mod.id ? String(mod.id) : "(ukjent)");
    continue;
  }
  ids.add(mod.id);
  kept.push(mod);
}

if (skipped.length) {
  console.warn("Moduler som ikke ble vist:", skipped.join(", "));
}

export const modules = kept;

export function findModule(id) {
  return modules.find((mod) => mod.id === id) || null;
}
