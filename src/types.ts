export type CursorShape = "beam" | "block" | "underline";

export interface AnimatedCursorTrailSettings {
  cursorShape: CursorShape;
  cursorColor: string;
  cursorOpacity: number;
  cursorBeamThickness: number;
  cursorUnderlineThickness: number;
  cursorBlinkInterval: number;
  cursorBlinkEasing: string;
  cursorStopBlinkingAfter: number;
  cursorTrailSpeed: number;
  cursorTrailOpacity: number;
}

export interface CursorBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface CursorRectLike {
  left: number;
  right: number;
  top: number;
  bottom: number;
}
