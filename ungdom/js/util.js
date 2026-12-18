/** Small helpers shared by the player. No network, no DOM assumptions beyond matchMedia. */

export function esc(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function asArray(value) {
  return Array.isArray(value) ? value : [];
}

export function paragraphs(value) {
  return asArray(value)
    .filter((part) => typeof part === "string" && part.trim() !== "")
    .map((part) => `<p>${esc(part)}</p>`)
    .join("");
}

export function reducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Keep new feedback above the sticky Tilbake/Neste bar. */
export function reveal(el) {
  if (!el || typeof el.getBoundingClientRect !== "function") return;
  const nav = document.querySelector(".nav");
  const navHeight = nav ? nav.getBoundingClientRect().height : 0;
  const rect = el.getBoundingClientRect();
  const limit = window.innerHeight - navHeight - 16;
  if (rect.bottom > limit) {
    window.scrollBy({
      top: rect.bottom - limit,
      behavior: reducedMotion() ? "auto" : "smooth",
    });
  }
}

export function answerKey(moduleId, stepId) {
  return `${moduleId}:${stepId}`;
}

/** Only colors we are willing to drop into a style attribute. */
export function safeColor(value, fallback) {
  const color = String(value || "").trim();
  if (/^#[0-9a-fA-F]{3,8}$/.test(color)) return color;
  if (/^(rgb|hsl)a?\([0-9.,%\s/]+\)$/.test(color)) return color;
  return fallback;
}

const FALLBACK_ICON =
  '<svg viewBox="0 0 32 32" aria-hidden="true" focusable="false"><circle cx="16" cy="16" r="6" fill="none" stroke="currentColor" stroke-width="1.75"/></svg>';

export function iconSvg(svg) {
  const value = String(svg || "").trim();
  if (!/^<svg\b/i.test(value) || !/<\/svg>$/i.test(value)) return FALLBACK_ICON;
  if (/<script|on\w+\s*=|javascript:/i.test(value)) return FALLBACK_ICON;
  return value;
}

export function clamp(number, min, max) {
  return Math.min(max, Math.max(min, number));
}

export function accentStyle(mod) {
  const light = safeColor(mod && mod.accent, "#1f6a62");
  const dark = safeColor(mod && mod.accentDark, light);
  return `--mod:${light};--mod-dark:${dark}`;
}
