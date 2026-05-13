import type { EditorView } from "@codemirror/view";
import type { AnimatedCursorTrailSettings, CursorBox, CursorRectLike } from "./types";

export function buildCursorBox(
  view: EditorView,
  settings: AnimatedCursorTrailSettings,
  coords: CursorRectLike,
  hostRect: DOMRect,
): CursorBox {
  const charWidth = Math.max(1, view.defaultCharacterWidth || 8);
  const lineHeight = Math.max(
    1,
    coords.bottom - coords.top || view.defaultLineHeight || 18,
  );
  const x = coords.left - hostRect.left + view.scrollDOM.scrollLeft;
  const y = coords.top - hostRect.top + view.scrollDOM.scrollTop;

  if (settings.cursorShape === "block") {
    return { x, y, width: charWidth, height: lineHeight };
  }

  if (settings.cursorShape === "underline") {
    const thickness = Math.max(1, settings.cursorUnderlineThickness);
    return { x, y: y + lineHeight - thickness, width: charWidth, height: thickness };
  }

  return {
    x,
    y,
    width: Math.max(1, settings.cursorBeamThickness),
    height: lineHeight,
  };
}

export function boxDistance(a: CursorBox, b: CursorBox): number {
  const ax = a.x + a.width / 2;
  const ay = a.y + a.height / 2;
  const bx = b.x + b.width / 2;
  const by = b.y + b.height / 2;
  return Math.hypot(bx - ax, by - ay);
}

export function moveToward(
  current: CursorBox,
  target: CursorBox,
  maxDelta: number,
): CursorBox {
  const dist = boxDistance(current, target);
  if (dist <= maxDelta) {
    return { x: target.x, y: target.y, width: target.width, height: target.height };
  }
  const t = maxDelta / dist;
  return {
    x: current.x + (target.x - current.x) * t,
    y: current.y + (target.y - current.y) * t,
    width: current.width + (target.width - current.width) * t,
    height: current.height + (target.height - current.height) * t,
  };
}
