/**
 * All personal state stays in localStorage on this device.
 * The key is also read by the tiny inline script in index.html (theme, before paint).
 * If you rename it, change both places.
 */
export const STORAGE_KEY = "abstinensa-ungdom-v1";

function empty() {
  return { v: 1, theme: null, modules: {}, answers: {} };
}

let cache = null;

function normalize(raw) {
  const state = empty();
  if (!raw || typeof raw !== "object") return state;
  state.theme = raw.theme === "light" || raw.theme === "dark" ? raw.theme : null;

  if (raw.modules && typeof raw.modules === "object") {
    for (const [id, value] of Object.entries(raw.modules)) {
      if (!/^[a-z0-9-]{1,40}$/.test(id) || !value || typeof value !== "object") continue;
      const step = Number(value.step);
      state.modules[id] = {
        step: Number.isFinite(step) && step >= 0 ? Math.floor(step) : 0,
        started: Boolean(value.started),
        done: Boolean(value.done),
      };
    }
  }

  if (raw.answers && typeof raw.answers === "object") {
    for (const [key, value] of Object.entries(raw.answers)) {
      if (typeof key !== "string" || key.length > 90) continue;
      const clean = cleanAnswer(value);
      if (clean !== undefined) state.answers[key] = clean;
    }
  }
  return state;
}

function cleanAnswer(value) {
  if (typeof value === "string") return value.slice(0, 2000);
  if (typeof value === "number" && Number.isFinite(value)) {
    return Math.max(0, Math.min(100, Math.round(value)));
  }
  if (Array.isArray(value) && value.every((item) => typeof item === "string")) {
    return value.slice(0, 30).map((item) => item.slice(0, 80));
  }
  if (value && typeof value === "object" && Array.isArray(value.counts)) {
    return {
      index: Math.max(0, Math.floor(Number(value.index) || 0)),
      counts: value.counts.slice(0, 8).map((n) => Math.max(0, Math.floor(Number(n) || 0))),
    };
  }
  if (value && typeof value === "object" && typeof value.id === "string") {
    return {
      id: value.id.slice(0, 80),
      label: String(value.label || "").slice(0, 240),
    };
  }
  return undefined;
}

function read() {
  if (cache) return cache;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    cache = normalize(raw ? JSON.parse(raw) : null);
  } catch {
    cache = empty();
  }
  return cache;
}

function write() {
  cache.v = 1;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cache));
    return true;
  } catch {
    return false;
  }
}

const blankModule = () => ({ step: 0, started: false, done: false });

export const storage = {
  getTheme() {
    return read().theme;
  },
  setTheme(theme) {
    read().theme = theme === "light" || theme === "dark" ? theme : null;
    return write();
  },
  getModule(id) {
    const found = read().modules[id];
    return found ? { step: found.step, started: found.started, done: found.done } : blankModule();
  },
  markStep(id, step, opts = {}) {
    const all = read();
    const prev = all.modules[id] || blankModule();
    const index = Number(step);
    all.modules[id] = {
      step: Number.isFinite(index) && index >= 0 ? Math.floor(index) : 0,
      started: true,
      done: Boolean(prev.done || opts.done),
    };
    return write();
  },
  getAnswer(key) {
    const value = read().answers[key];
    if (Array.isArray(value)) return value.slice();
    if (value && typeof value === "object") return { ...value, counts: value.counts ? value.counts.slice() : undefined };
    return value;
  },
  setAnswer(key, value) {
    const all = read();
    if (value == null || value === "" || (Array.isArray(value) && value.length === 0)) {
      delete all.answers[key];
      return write();
    }
    const clean = cleanAnswer(value);
    if (clean === undefined) return false;
    all.answers[key] = clean;
    return write();
  },
  wipeContent() {
    const theme = read().theme;
    cache = { v: 1, theme, modules: {}, answers: {} };
    return write();
  },
};
