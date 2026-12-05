// DDB dice picker: browse the D&D Beyond dice catalog, preview a set, download it, and choose
// which sets Dice So Nice gets. The data comes from a source (picker/sources.mjs), the choice is
// the `enabledSets` setting, read at registration.
//
// Dice So Nice cannot unregister a system, so enabling or disabling takes effect on reload; the
// picker offers one when the choice changed.

import { DIE_TYPES, systemId } from "../sets.mjs";
import { HOST, asset, polyhedronActive, polyhedronApi } from "../config.mjs";
import { defaultSource, DOWNLOAD_TIER } from "./sources.mjs";
import { getEnabledSets, updateEnabledSets } from "../settings.mjs";
import { planPolyhedron, syncPolyhedron } from "../polyhedron.mjs";

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

// Dice So Nice itself, not Polyhedron's stand-in game.dice3d (it fills one in when DSN is off).
const dsnActive = () => !!game.modules.get("dice-so-nice")?.active;

export class DdbDicePicker extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS = {
    id: "ddb-dice-picker",
    classes: ["ddb-dice-picker"],
    window: { title: "D&D Beyond Dice", icon: "fa-solid fa-dice-d20", resizable: true },
    position: { width: 760, height: 680 },
    actions: {
      preview: DdbDicePicker.#onPreview,
      download: DdbDicePicker.#onDownload,
      toggle: DdbDicePicker.#onToggle,
      filter: DdbDicePicker.#onFilter,
      polyhedron: DdbDicePicker.#onPolyhedron,
      reload: () => foundry.utils.debouncedReload(),
    },
  };

  // A getter: the template's URL depends on the host (config.mjs), set after this file loads.
  static get PARTS() {
    return { main: { template: asset("templates/picker.hbs"), scrollable: [".ddb-dice-list"] } };
  }

  /** source: see sources.mjs. Defaults to the host's (HOST.source), else defaultSource(). */
  constructor(options = {}) {
    super(options);
    this.source = options.source ?? HOST.source?.() ?? defaultSource();
    this.filter = "owned"; // owned | enabled | all
    this.search = "";
    this.busy = new Map(); // set id -> progress text
    this.sets = null;
    this.initialEnabled = new Set(getEnabledSets() ?? []);
    this.polyhedronBusy = null; // progress text while sets are sent to Polyhedron
  }

  async _prepareContext() {
    this.sets ??= await this.source.listSets().catch((err) => {
      ui.notifications.error(`DDB dice: ${err.message}`);
      return [];
    });
    const enabledSetting = getEnabledSets();
    const isEnabled = (s) => (enabledSetting ? enabledSetting.includes(s.id) : s.downloaded);
    const q = this.search.toLowerCase();
    const shown = this.sets
      .filter((s) => (this.filter === "all" ? true : this.filter === "enabled" ? isEnabled(s) : s.owned))
      .filter((s) => !q || `${s.fullName} ${s.familyName}`.toLowerCase().includes(q));
    const registered = game.dice3d?.DiceFactory?.systems;
    const polyhedron = await this.#polyhedronContext();
    const families = new Map();
    for (const s of shown) {
      if (!families.has(s.familyName)) families.set(s.familyName, []);
      families.get(s.familyName).push({
        ...s,
        enabled: isEnabled(s),
        live: !!registered?.has(systemId(s.bundlePath, s.manifest)),
        inPolyhedron: !!polyhedron?.current.has(s.id),
        busy: this.busy.get(s.id),
      });
    }
    const now = new Set(enabledSetting ?? []);
    const changed =
      enabledSetting && (now.size !== this.initialEnabled.size || [...now].some((id) => !this.initialEnabled.has(id)));
    return {
      dsn: dsnActive(),
      polyhedron,
      sourceLabel: this.source.label,
      canDownload: this.source.canDownload,
      downloadTier: DOWNLOAD_TIER,
      filter: this.filter,
      search: this.search,
      counts: {
        owned: this.sets.filter((s) => s.owned).length,
        downloaded: this.sets.filter((s) => s.downloaded).length,
        enabled: this.sets.filter(isEnabled).length,
        all: this.sets.length,
      },
      families: [...families].map(([name, sets]) => ({ name, sets })),
      // Only Dice So Nice needs a reload; Polyhedron takes sets from a download or the send button.
      needsReload: changed && dsnActive(),
    };
  }

  /**
   * The Polyhedron bar (GM only, Polyhedron active): how many added sets Polyhedron has from this
   * export version and what a send would do, or null when there is no bar to show.
   */
  async #polyhedronContext() {
    if (!game.user.isGM || !polyhedronActive()) return null;
    const plan = await planPolyhedron(polyhedronApi()).catch(() => null);
    if (!plan) return { ready: false, canSend: false, busy: this.polyhedronBusy, current: new Set() };
    const pending = plan.todo.length + plan.remove.length;
    return {
      ready: true,
      canSend: !this.polyhedronBusy,
      busy: this.polyhedronBusy,
      current: plan.current,
      added: plan.chosen.length,
      inPolyhedron: plan.current.size,
      remove: plan.remove.length,
      pending,
    };
  }

  // The running (or last) Polyhedron send; sends queue behind it, see #sendToPolyhedron.
  #polyhedronRun = Promise.resolve();

  #searchCaret = null; // [start, end] of the search box's selection while it has focus, across a render
  #renderSearch = foundry.utils.debounce(() => this.render({ parts: ["main"] }), 250);

  async _preRender(context, options) {
    await super._preRender(context, options);
    const input = this.element?.querySelector("input[name=search]");
    this.#searchCaret = input && input === document.activeElement ? [input.selectionStart, input.selectionEnd] : null;
  }

  _onRender(context, options) {
    super._onRender(context, options);
    const input = this.element.querySelector("input[name=search]");
    if (!input) return;
    // The value is stored on every keystroke and only the re-filter is debounced, so a render
    // landing between keystrokes (a download finishing, say) rebuilds the box with what was typed.
    input.addEventListener("input", (ev) => {
      this.search = ev.target.value;
      this.#renderSearch();
    });
    if (this.#searchCaret) {
      input.focus();
      input.setSelectionRange(...this.#searchCaret);
      this.#searchCaret = null;
    }
  }

  /**
   * Shows progress text in place rather than re-rendering: a render per downloaded file rebuilds
   * the list, which resets scrolling mid-gesture. A row that is not shown keeps the text in `busy`
   * for the next render.
   */
  #showProgress(selector, text) {
    const el = this.element?.querySelector(selector);
    if (el) el.textContent = text;
  }

  // Static: the action handlers below are static (ApplicationV2 calls them with the app as this).
  static #find(app, target) {
    const id = target.closest("[data-set-id]")?.dataset.setId;
    return app.sets.find((s) => s.id === id);
  }

  static #onFilter(_event, target) {
    this.filter = target.dataset.filter;
    this.render();
  }

  // Preview: a throw of the set's dice when it is registered in Dice So Nice; else its picture.
  static async #onPreview(_event, target) {
    const set = DdbDicePicker.#find(this, target);
    const id = systemId(set.bundlePath, set.manifest);
    if (!game.dice3d?.DiceFactory?.systems?.has(id)) {
      new foundry.applications.api.DialogV2({
        window: { title: set.fullName },
        content: `<img src="${set.avatarUrl}" alt="" style="display:block;margin:0 auto;max-width:100%">
          <p>${!set.owned ? "Not on your D&amp;D Beyond account." : set.downloaded ? "Add this set and reload to roll it here." : "Download this set to roll it here."}</p>`,
        buttons: [{ action: "ok", label: "Close", default: true }],
      }).render(true);
      return;
    }
    const roll = await new Roll(DIE_TYPES.map((d) => `1${d}`).join("+")).evaluate();
    for (const term of roll.dice) term.options.appearance = { system: id };
    game.dice3d.showForRoll(roll, game.user, false); // shown to this user only
  }

  /** @this {DdbDicePicker} */
  static async #onDownload(_event, target) {
    const set = DdbDicePicker.#find(this, target);
    if (!this.source.canDownload) return ui.notifications.warn("This source cannot download sets.");
    this.busy.set(set.id, "starting");
    this.render();
    try {
      await this.source.downloadSet(set, (done, total) => {
        const text = `${done} / ${total}`;
        this.busy.set(set.id, text);
        this.#showProgress(`[data-set-id="${globalThis.CSS.escape(String(set.id))}"] .ddb-dice-progress-text`, text);
      });
      set.downloaded = true;
      // With no explicit list every downloaded set is enabled; once the user has toggled one, the
      // list is explicit and a new download would be left out of Dice So Nice without this.
      await updateEnabledSets((enabled) => (enabled && !enabled.includes(set.id) ? [...enabled, set.id] : null));
      // Sets register with Dice So Nice at startup (index.mjs), so a new one needs a reload there;
      // Polyhedron takes it at once, from the send below.
      ui.notifications.info(
        dsnActive()
          ? `${set.fullName} downloaded. Reload Foundry to roll it with Dice So Nice.`
          : `${set.fullName} downloaded.`,
      );
      // Not awaited: the row stops spinning now and the Polyhedron bar shows the export.
      // force: a set downloaded again has new files, whatever Polyhedron's record says.
      if (this.#polyhedronReady()) this.#sendToPolyhedron({ ids: [set.id], force: true });
    } catch (err) {
      ui.notifications.error(`${set.fullName}: ${err.message}`);
    } finally {
      this.busy.delete(set.id);
      this.render();
    }
  }

  // Sends the added sets to Polyhedron: exports the missing or outdated ones and removes the ones
  // no longer added. With nothing pending it rebuilds every added set (after a manual change in
  // Polyhedron, or to pick up a re-downloaded set).
  /** @this {DdbDicePicker} */
  static async #onPolyhedron() {
    if (this.polyhedronBusy) return;
    const plan = await planPolyhedron(polyhedronApi()).catch(() => null);
    if (!plan) return ui.notifications.warn("Polyhedron is not ready yet.");
    await this.#sendToPolyhedron({ force: !plan.todo.length && !plan.remove.length });
  }

  /** Whether this user can send sets to Polyhedron now (GM, Polyhedron active and loaded). */
  #polyhedronReady() {
    return game.user.isGM && polyhedronActive() && !!polyhedronApi()?.importDice;
  }

  /**
   * Runs syncPolyhedron (options as there, less onProgress) with its progress in the Polyhedron
   * bar. One send at a time: two at once would both export a set into the same folder and import
   * it twice, so a send asked for while one runs (a second download finishing, say) waits for it.
   */
  #sendToPolyhedron(options) {
    this.#polyhedronRun = this.#polyhedronRun.then(async () => {
      this.polyhedronBusy = "starting";
      this.render();
      try {
        await syncPolyhedron(polyhedronApi(), {
          ...options,
          onProgress: (done, total, set) => {
            if (!set) return;
            this.polyhedronBusy = `${set.name ?? set.id} (${done + 1} of ${total})`;
            this.#showProgress(".ddb-dice-polyhedron-progress", this.polyhedronBusy);
          },
        });
      } catch (err) {
        ui.notifications.error(`D&D Beyond dice: ${err.message}`);
      } finally {
        this.polyhedronBusy = null;
        this.render();
      }
    });
    return this.#polyhedronRun;
  }

  // Add to / remove from Dice So Nice. The first change turns "every downloaded set" into an
  // explicit list.
  static async #onToggle(_event, target) {
    const set = DdbDicePicker.#find(this, target);
    await updateEnabledSets((enabled) => {
      const current = enabled ?? this.sets.filter((s) => s.downloaded).map((s) => s.id);
      return current.includes(set.id) ? current.filter((id) => id !== set.id) : [...current, set.id];
    });
    this.render();
  }
}
