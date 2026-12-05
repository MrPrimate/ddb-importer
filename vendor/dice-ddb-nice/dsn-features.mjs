// The library's one settings window, "D&D Beyond Dice Settings": the display settings (per user:
// tone mapping, effect model size) and one switch per feature that changes Dice So Nice's own
// methods (dsn-wrappers.mjs), with what it gives, what is lost without it and a risk guess.
// The feature switches are a world setting, so only a GM can change them; anyone can open the
// window for their own display settings.

import {
  FEATURES,
  RISK_LABELS,
  featureEnabled,
  setFeatures,
  activeFeatures,
  integrationInstalled,
} from "./dsn-wrappers.mjs";

import { asset, getSetting, setSetting } from "./config.mjs";
const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

export class DiceSettingsConfig extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS = {
    id: "ddb-dsn-features",
    tag: "form",
    classes: ["ddb-dsn-features"],
    window: { title: "D&D Beyond Dice Settings", icon: "fa-solid fa-dice-d20", resizable: true },
    position: { width: 640, height: "auto" },
    form: { handler: DiceSettingsConfig.#onSubmit, closeOnSubmit: true },
    actions: {
      all: DiceSettingsConfig.#onAll,
    },
  };

  // A getter: the template's URL depends on the host (config.mjs), set after this file loads.
  static get PARTS() {
    return { main: { template: asset("templates/dsn-features.hbs"), scrollable: [".ddb-dsn-scroll"] } };
  }

  async _prepareContext() {
    const active = new Set(activeFeatures());
    return {
      isGM: game.user.isGM,
      libWrapper: !!globalThis.libWrapper,
      installed: integrationInstalled(),
      toneMapping: !!getSetting("toneMapping"),
      effectModelScale: Number(getSetting("effectModelScale") ?? 1),
      features: FEATURES.map((f) => ({
        ...f,
        enabled: featureEnabled(f.id),
        active: active.has(f.id),
        riskLabel: RISK_LABELS[f.risk],
        wraps: f.wraps.map(([, type, name]) => ({ name, type })),
      })),
    };
  }

  // Feature switches are named feature.<id> so their ids cannot collide with the display settings.
  static async #onSubmit(_event, _form, formData) {
    const data = foundry.utils.expandObject(formData.object);
    const toneMapping = !!data.toneMapping;
    const toneChanged = toneMapping !== !!getSetting("toneMapping");
    await setSetting("toneMapping", toneMapping);
    const scale = Number(data.effectModelScale);
    if (Number.isFinite(scale)) await setSetting("effectModelScale", scale);
    if (game.user.isGM) {
      await setFeatures(Object.fromEntries(FEATURES.map((f) => [f.id, !!data.feature?.[f.id]])));
    }
    // Tone mapping is read when materials are built, so it only applies after a reload.
    if (toneChanged) await foundry.applications.settings.SettingsConfig.reloadConfirm({ world: false });
  }

  /** Ticks or clears every feature switch (data-value="on" / "off"); saved with the form. */
  static #onAll(_event, target) {
    const on = target.dataset.value === "on";
    for (const input of this.element.querySelectorAll("input[name^='feature.']")) input.checked = on;
  }
}
