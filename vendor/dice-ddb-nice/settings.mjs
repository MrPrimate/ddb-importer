// Settings: which DDB sets Dice So Nice gets, tone mapping, effect model size, the integration
// switches, and (when the host wants them, config.mjs) the picker and the settings window as
// settings menus. Registered under the host module's id with its key prefix. Tone mapping and
// effect model size are not shown in Foundry's settings: the settings window (dsn-features.mjs)
// holds them with the integration switches, so every host has them in one place.

import { HOST, registerSetting, registerMenu, getSetting, setSetting } from "./config.mjs";
import { DdbDicePicker } from "./picker/picker.mjs";
import { DiceSettingsConfig } from "./dsn-features.mjs";
import { registerFeatureSetting, syncWrappers } from "./dsn-wrappers.mjs";

export function registerSettings() {
  // Set ids (DDB's, e.g. "00401") to register; null = every set that is available locally.
  registerSetting("enabledSets", {
    scope: "world",
    config: false,
    type: Object,
    default: null,
  });
  // DSN's ACES tone mapping darkens and desaturates DDB's colours (Babylon's tray has none): off by
  // default for DDB dice, a per-user switch. Read when materials are built: reload to apply.
  registerSetting("toneMapping", {
    name: "Tone map D&D Beyond dice",
    hint: "Apply Dice So Nice's film-style tone mapping to D&D Beyond dice too. Off matches D&D Beyond's own dice tray more closely (brighter, more saturated colours).",
    scope: "client",
    config: false,
    type: Boolean,
    default: false,
    requiresReload: true,
  });
  // Crit creatures and other effect models are DDB's size against the die, which on DSN's board
  // (dice further away than in DDB's tray) fills much of the screen. Read as each model is built.
  registerSetting("effectModelScale", {
    name: "Size of D&D Beyond effect models",
    hint: "Scales the extra models D&D Beyond plays on crits, fumbles and removal (Themberchaud's dragon, Bigby's hand, airships, the magma pool) against the die. 1 is D&D Beyond's own size. Models that are part of every roll (LEGO tiles, Dice of Many Things cards) keep the die's size.",
    scope: "client",
    config: false,
    type: Number,
    range: { min: 0.25, max: 1.5, step: 0.05 },
    default: 1,
  });
  // Features that wrap Dice So Nice's own methods (dsn-wrappers.mjs); applied live on change.
  registerFeatureSetting(() => syncWrappers());
  if (!HOST.menus) return;
  registerMenu("picker", {
    name: "D&D Beyond Dice",
    label: "Choose dice",
    hint: "Preview, download and choose which D&D Beyond dice sets Dice So Nice offers.",
    icon: "fa-solid fa-dice-d20",
    type: DdbDicePicker,
    restricted: true,
  });
  // Not restricted: the display settings are each user's own (the window locks the world-wide
  // integration switches for players).
  registerMenu("settingsMenu", {
    name: "D&D Beyond dice settings",
    label: "Configure",
    hint: "How D&D Beyond dice look (tone mapping, effect model size), and each feature that changes how Dice So Nice itself behaves, with a risk level.",
    icon: "fa-solid fa-sliders",
    type: DiceSettingsConfig,
    restricted: false,
  });
}

export const getEnabledSets = () => {
  const v = getSetting("enabledSets");
  return Array.isArray(v) ? v : null;
};
export const setEnabledSets = (ids) => setSetting("enabledSets", [...new Set(ids)]);

// enabledSets is a whole list read, changed and written back, so changes from overlapping picker
// actions (two downloads finishing, a toggle during a download) go one at a time, each reading
// the list as the previous one left it.
let enabledQueue = null;
/**
 * Applies change(current) to enabledSets in turn with every other update from this client.
 * current is the explicit list or null (every downloaded set); change returns the new list, or
 * null to leave the setting as it is.
 */
export function updateEnabledSets(change) {
  enabledQueue ??= new foundry.utils.Semaphore(1);
  return enabledQueue.add(async () => {
    const next = change(getEnabledSets());
    if (next) await setEnabledSets(next);
  });
}
