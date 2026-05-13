import type { Extension } from "@codemirror/state";
import { EditorView, ViewPlugin, type ViewUpdate } from "@codemirror/view";
import type { AnimatedCursorTrailSettings, CursorBox } from "./types";
import { buildCursorBox, boxDistance, moveToward } from "./cursor-math";

export function createAnimatedCursorTrailExtension(
  getSettings: () => AnimatedCursorTrailSettings,
): Extension {
  return ViewPlugin.fromClass(
    class AnimatedCursorTrailView {
      private readonly view: EditorView;
      private readonly layer: HTMLDivElement;
      private readonly cursor: HTMLDivElement;
      private readonly trail: HTMLDivElement;
      private animFrame: number | null = null;
      private idleTimer: number | null = null;
      private idle = false;
      private destroyed = false;

      private targetBox: CursorBox | null = null;
      private tailBox: CursorBox | null = null;
      private lastTime = 0;
      private tailSpeed = 0;
      private smoothedTarget: CursorBox | null = null;

      private readonly onScroll = () => this.scheduleLoop();
      private readonly onResize = () => this.scheduleLoop();
      private readonly onKeydown = () => {
        this.registerActivity();
        this.scheduleLoop();
      };
      private readonly onPointer = () => {
        this.registerActivity();
        this.scheduleLoop();
      };

      constructor(view: EditorView) {
        this.view = view;
        this.view.dom.classList.add("animated-cursor-trail-enabled");

        if (getComputedStyle(this.view.scrollDOM).position === "static") {
          this.view.scrollDOM.style.position = "relative";
        }

        this.layer = document.createElement("div");
        this.layer.className = "animated-cursor-trail-layer";

        this.trail = document.createElement("div");
        this.trail.className = "animated-cursor-trail-segment";
        this.trail.style.display = "none";

        this.cursor = document.createElement("div");
        this.cursor.className = "animated-cursor-trail-primary";

        this.layer.appendChild(this.trail);
        this.layer.appendChild(this.cursor);
        this.view.scrollDOM.appendChild(this.layer);

        this.view.scrollDOM.addEventListener("scroll", this.onScroll, {
          passive: true,
        });
        window.addEventListener("resize", this.onResize);
        this.view.dom.addEventListener("keydown", this.onKeydown, true);
        this.view.dom.addEventListener("pointerdown", this.onPointer, true);

        this.scheduleLoop();
      }

      update(update: ViewUpdate): void {
        if (
          update.docChanged ||
          update.selectionSet ||
          update.viewportChanged ||
          update.geometryChanged ||
          update.focusChanged
        ) {
          this.registerActivity();
          this.scheduleLoop();
        }
      }

      destroy(): void {
        this.destroyed = true;
        if (this.animFrame !== null) cancelAnimationFrame(this.animFrame);
        if (this.idleTimer !== null) window.clearTimeout(this.idleTimer);
        this.view.scrollDOM.removeEventListener("scroll", this.onScroll);
        window.removeEventListener("resize", this.onResize);
        this.view.dom.removeEventListener("keydown", this.onKeydown, true);
        this.view.dom.removeEventListener("pointerdown", this.onPointer, true);
        this.layer.remove();
        this.view.dom.classList.remove("animated-cursor-trail-enabled");
      }

      private registerActivity(): void {
        const settings = getSettings();
        this.idle = false;
        this.cursor.classList.remove("animated-cursor-trail-idle");

        if (this.idleTimer !== null) {
          window.clearTimeout(this.idleTimer);
          this.idleTimer = null;
        }

        if (settings.cursorStopBlinkingAfter > 0) {
          this.idleTimer = window.setTimeout(() => {
            this.idle = true;
            this.cursor.classList.add("animated-cursor-trail-idle");
          }, settings.cursorStopBlinkingAfter * 1000);
        }
      }

      private scheduleLoop(): void {
        if (this.destroyed || this.animFrame !== null) return;
        this.animFrame = requestAnimationFrame((t) => this.loop(t));
      }

      private loop(now: number): void {
        this.animFrame = null;
        if (this.destroyed) return;

        const settings = getSettings();
        const dt =
          this.lastTime === 0
            ? 0
            : Math.min((now - this.lastTime) / 1000, 0.05);
        this.lastTime = now;

        const selection = this.view.state.selection.main;
        if (!this.view.hasFocus || !selection.empty) {
          this.cursor.style.display = "none";
          this.trail.style.display = "none";
          return;
        }

        const coords = this.view.coordsAtPos(selection.head);
        if (!coords) {
          this.cursor.style.display = "none";
          this.trail.style.display = "none";
          return;
        }

        const hostRect = this.view.scrollDOM.getBoundingClientRect();
        const newTarget = buildCursorBox(this.view, settings, coords, hostRect);

        if (!this.targetBox) {
          this.targetBox = newTarget;
          this.tailBox = {
            x: newTarget.x,
            y: newTarget.y,
            width: newTarget.width,
            height: newTarget.height,
          };
        } else {
          this.targetBox = newTarget;
        }

        if (!this.smoothedTarget) {
          this.smoothedTarget = { ...newTarget };
        } else if (boxDistance(this.smoothedTarget, newTarget) > 100) {
          this.smoothedTarget = { ...newTarget };
        } else {
          const s = 0.3;
          this.smoothedTarget.x += (newTarget.x - this.smoothedTarget.x) * s;
          this.smoothedTarget.y += (newTarget.y - this.smoothedTarget.y) * s;
          this.smoothedTarget.width +=
            (newTarget.width - this.smoothedTarget.width) * s;
          this.smoothedTarget.height +=
            (newTarget.height - this.smoothedTarget.height) * s;
        }

        this.cursor.style.display = "block";
        this.cursor.className = `animated-cursor-trail-primary animated-cursor-trail-shape-${settings.cursorShape}`;
        if (settings.cursorBlinkInterval > 0 && !this.idle) {
          this.cursor.classList.add("animated-cursor-trail-blinking");
        }
        if (this.idle) {
          this.cursor.classList.add("animated-cursor-trail-idle");
        }
        this.layer.style.setProperty(
          "--animated-cursor-trail-color",
          settings.cursorColor,
        );
        this.cursor.style.opacity = String(settings.cursorOpacity);
        this.cursor.style.transform = `translate(${this.targetBox.x}px, ${this.targetBox.y}px)`;
        this.cursor.style.width = `${this.targetBox.width}px`;
        this.cursor.style.height = `${this.targetBox.height}px`;
        this.cursor.style.setProperty(
          "--animated-cursor-blink-duration",
          `${Math.max(0.1, settings.cursorBlinkInterval * 2)}s`,
        );
        this.cursor.style.setProperty(
          "--animated-cursor-blink-easing",
          settings.cursorBlinkEasing,
        );

        const trailDist = boxDistance(this.tailBox!, this.smoothedTarget!);
        if (trailDist > 0.5 && dt > 0) {
          const stiffness = settings.cursorTrailSpeed / 10;
          const damping = 2 * Math.sqrt(stiffness);
          this.tailSpeed = Math.max(
            0,
            this.tailSpeed +
              (stiffness * trailDist - damping * this.tailSpeed) * dt,
          );
          const step = Math.min(this.tailSpeed * dt, trailDist);
          this.tailBox = moveToward(this.tailBox!, this.smoothedTarget!, step);
        } else {
          this.tailSpeed = 0;
        }

        const finalDist = boxDistance(this.tailBox!, this.smoothedTarget!);
        if (finalDist > 1) {
          this.trail.style.display = "block";
          this.trail.className = `animated-cursor-trail-segment animated-cursor-trail-shape-${settings.cursorShape}`;

          const c = this.smoothedTarget!;
          const t = this.tailBox!;

          const minX = Math.min(c.x, t.x);
          const minY = Math.min(c.y, t.y);
          const maxX = Math.max(c.x + c.width, t.x + t.width);
          const maxY = Math.max(c.y + c.height, t.y + t.height);

          const w = maxX - minX;
          const h = maxY - minY;

          if (w < 1 || h < 1) {
            this.trail.style.display = "none";
          } else {
            const px = (x: number) => (((x - minX) / w) * 100).toFixed(2) + "%";
            const py = (y: number) => (((y - minY) / h) * 100).toFixed(2) + "%";

            const poly = [
              `${px(c.x)} ${py(c.y)}`,
              `${px(c.x + c.width)} ${py(c.y)}`,
              `${px(t.x + t.width)} ${py(t.y)}`,
              `${px(t.x + t.width)} ${py(t.y + t.height)}`,
              `${px(t.x)} ${py(t.y + t.height)}`,
              `${px(c.x)} ${py(c.y + c.height)}`,
            ].join(", ");

            this.trail.style.left = `${minX}px`;
            this.trail.style.top = `${minY}px`;
            this.trail.style.width = `${w}px`;
            this.trail.style.height = `${h}px`;
            this.trail.style.transform = "none";
            this.trail.style.clipPath = `polygon(${poly})`;
            this.trail.style.opacity = String(settings.cursorTrailOpacity);
          }
        } else {
          this.trail.style.display = "none";
          this.tailBox = {
            x: this.smoothedTarget!.x,
            y: this.smoothedTarget!.y,
            width: this.smoothedTarget!.width,
            height: this.smoothedTarget!.height,
          };
        }

        this.animFrame = requestAnimationFrame((t) => this.loop(t));
      }
    },
  );
}
