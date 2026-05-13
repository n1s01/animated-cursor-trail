import { App, PluginSettingTab, Setting } from "obsidian";
import type { AnimatedCursorTrailSettings } from "./types";
import { DEFAULT_SETTINGS } from "./constants";

export interface AnimatedCursorTrailPluginAPI {
  settings: AnimatedCursorTrailSettings;
  saveSettings(): Promise<void>;
}

export class AnimatedCursorTrailSettingTab extends PluginSettingTab {
  private readonly plugin: AnimatedCursorTrailPluginAPI;

  constructor(app: App, plugin: AnimatedCursorTrailPluginAPI) {
    super(app, plugin as never);
    this.plugin = plugin;
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();
    containerEl.createEl("h2", { text: "Animated Cursor Trail" });

    new Setting(containerEl)
      .setName("Trail color")
      .setDesc("Leave empty to use theme accent color.")
      .addText((t) =>
        t
          .setPlaceholder("CSS color")
          .setValue(
            this.plugin.settings.cursorColor === DEFAULT_SETTINGS.cursorColor
              ? ""
              : this.plugin.settings.cursorColor,
          )
          .onChange(async (value) => {
            this.plugin.settings.cursorColor =
              value.trim() || DEFAULT_SETTINGS.cursorColor;
            await this.plugin.saveSettings();
          }),
      );

    new Setting(containerEl)
      .setName("Trail opacity")
      .setDesc("Opacity of the trail.")
      .addSlider((s) =>
        s
          .setLimits(0.05, 1, 0.05)
          .setValue(this.plugin.settings.cursorTrailOpacity)
          .setDynamicTooltip()
          .onChange(async (value) => {
            this.plugin.settings.cursorTrailOpacity = value;
            await this.plugin.saveSettings();
          }),
      );

    new Setting(containerEl)
      .setName("Trail speed")
      .setDesc("How fast the trail catches up, in pixels per second.")
      .addSlider((s) =>
        s
          .setLimits(2000, 8000, 50)
          .setValue(this.plugin.settings.cursorTrailSpeed)
          .setDynamicTooltip()
          .onChange(async (value) => {
            this.plugin.settings.cursorTrailSpeed = value;
            await this.plugin.saveSettings();
          }),
      );
  }
}
