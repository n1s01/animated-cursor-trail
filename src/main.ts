import type { Extension } from "@codemirror/state";
import { Plugin } from "obsidian";
import type { AnimatedCursorTrailSettings } from "./types";
import { DEFAULT_SETTINGS } from "./constants";
import { createAnimatedCursorTrailExtension } from "./cursor-view";
import { AnimatedCursorTrailSettingTab } from "./settings";

export default class AnimatedCursorTrailPlugin extends Plugin {
  settings: AnimatedCursorTrailSettings = DEFAULT_SETTINGS;
  private editorExtensions: Extension[] = [];

  async onload(): Promise<void> {
    await this.loadSettings();
    this.editorExtensions.push(createAnimatedCursorTrailExtension(() => this.settings));
    this.registerEditorExtension(this.editorExtensions);
    this.addSettingTab(new AnimatedCursorTrailSettingTab(this.app, this));
  }

  async loadSettings(): Promise<void> {
    const loaded = (await this.loadData()) as Partial<AnimatedCursorTrailSettings> | null;
    this.settings = Object.assign({}, DEFAULT_SETTINGS, loaded ?? {});
  }

  async saveSettings(): Promise<void> {
    await this.saveData({
      cursorColor: this.settings.cursorColor,
      cursorTrailOpacity: this.settings.cursorTrailOpacity,
      cursorTrailSpeed: this.settings.cursorTrailSpeed,
    });
    this.editorExtensions.splice(
      0,
      this.editorExtensions.length,
      createAnimatedCursorTrailExtension(() => this.settings),
    );
    this.app.workspace.updateOptions();
  }
}
