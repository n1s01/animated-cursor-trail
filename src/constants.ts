import type { AnimatedCursorTrailSettings } from "./types";

export const DEFAULT_SETTINGS: AnimatedCursorTrailSettings = {
  cursorShape: "beam",
  cursorColor: "var(--text-accent)",
  cursorOpacity: 1,
  cursorBeamThickness: 2,
  cursorUnderlineThickness: 2,
  cursorBlinkInterval: 0.5,
  cursorBlinkEasing: "ease-in-out",
  cursorStopBlinkingAfter: 0,
  cursorTrailSpeed: 4000,
  cursorTrailOpacity: 0.6,
};
