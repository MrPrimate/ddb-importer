// DDB's trigger effects as Dice So Nice special effects (DSN settings, Special effects tab): a
// user picks a die type and result (a natural 1, say) and one of these, then a set. The effect
// plays that set's maxRoll, minRoll or removal effects on the die, as DDB's tray would:
//
// - On a die of that set: everything, as on a real max roll or removal (the die's own animations,
//   particles, sounds, sibling models, the dissolve).
// - On any other die (DSN's, or another DDB set's): the set's sibling models and sounds, at the
//   die's size. A removal effect also melts the die away: dissolved if it is a DDB die with a
//   dissolve texture, else shrunk over DDB's die removal timing.
//
// DSN keeps an effect in its render queue until it is destroyed, and holds the roll's hide until
// the queue is empty: the effect ends when the die's DDB effects have.

import { DSN } from "./dsn-api.mjs";

const KINDS = [
  { key: "maxRoll", id: "ddbMaxRollEffect", name: "D&D Beyond: max roll effect" },
  { key: "minRoll", id: "ddbMinRollEffect", name: "D&D Beyond: min roll effect" },
  { key: "removal", id: "ddbRemovalEffect", name: "D&D Beyond: removal effect", variants: true },
];

// Removal variants: DDB picks crit, fail or other from the die's result; "rolled" does the same.
const VARIANTS = [
  { id: "rolled", name: "As rolled" },
  { id: "fail", name: "Fail (as a 1)" },
  { id: "other", name: "Other (neither 1 nor max)" },
  { id: "crit", name: "Crit (as a max roll)" },
];

const SELECT = (name, list) => `<div class="form-group">
  <label>${name}</label>
  <div class="form-fields">
    <select name="sfxLine[{{id}}][options][${list}]">{{#each ${list}List}}<option value="{{id}}" {{#if selected}}selected{{/if}}>{{name}}</option>{{/each}}</select>
  </div>
</div>`;

/**
 * Registers the effects with DSN. api: { sets(kind) -> [{ id, name }] (registered sets with such
 * an effect), play(dicemesh, systemId|null, kind, variant, { muted }) -> boolean (false: nothing
 * to play), busy(dicemesh) -> seconds left of the die's DDB effects }.
 */
export function installSfx(dice3d, api) {
  for (const kind of KINDS) {
    class DdbEffect extends DSN.DiceSFX {
      static id = kind.id;
      static specialEffectName = kind.name;
      static PLAY_ONLY_ONCE_PER_MESH = true;

      static getDialogContent(line, id) {
        const base = super.getDialogContent(line, id);
        const set = line?.options?.ddbSet ?? "";
        const variant = line?.options?.ddbVariant ?? "rolled";
        const sets = [{ id: "", name: "The die's own set" }, ...api.sets(kind.key)];
        return {
          content:
            base.content +
            SELECT("D&D Beyond set", "ddbSet") +
            (kind.variants ? SELECT("Removal as", "ddbVariant") : ""),
          data: {
            ...base.data,
            ddbSetList: sets.map((s) => ({ ...s, selected: s.id === set })),
            ddbVariantList: VARIANTS.map((v) => ({ ...v, selected: v.id === variant })),
          },
        };
      }

      async play(options = {}) {
        const ok = await api.play(this.dicemesh, options.ddbSet || null, kind.key, options.ddbVariant || "rolled", {
          muted: this.volume === 0,
        });
        if (!ok) return false;
        this.started = performance.now();
        this.renderReady = true;
      }

      render() {
        if (!this.renderReady || this.destroyed) return;
        const age = performance.now() - this.started;
        // A moment for triggers waiting on models; 20 s at most.
        if ((age > 300 && !(api.busy(this.dicemesh) > 0)) || age > 20000) this.destroy();
      }

      destroy() {
        this.destroyed = true;
      }
    }
    dice3d.addSFXMode(DdbEffect);
  }
}

// --- Hold for animations, removal before the hide ---
//
// DSN does not hide a finished roll while its special effect queue has something in it, and hides
// it (after its usual timeBeforeHide) once the queue empties. So a DDB die gets this effect added to
// its own special effects as it spawns, and DSN plays it with the throw's other effects. It stays
// in the queue:
//
// - hold: until the die's sibling animations are done (Themberchaud's dragon takes about 7 s),
//   20 s at most;
// - removal: then, once the result has been shown for DSN's timeBeforeHide, it plays the die's
//   removal (dissolve, melt, sounds) and waits for it, 6 s at most. DSN then hides the empty tray.
//   Skipped for persistent dice and when DSN's hide after roll is off (the dice stay).
//
// No DSN method is changed. A new throw moves the die to the dead list, where it stays on the table
// (and keeps animating) until DSN clears the board: with removal on, the die's removal plays then,
// as DDB's tray clears the last roll when the next starts; otherwise the effect lets go.

const HOLD_ID = "ddbHoldForAnimations";
let holdInstalled = false;

// DSN's own defaults for the settings read here (its DsnSettings is not exported).
const dsnConfig = () => ({
  hideAfterRoll: true,
  timeBeforeHide: 2000,
  ...(game.user.getFlag("dice-so-nice", "settings") ?? {}),
});

/**
 * Registers the hold effect. api: { timeLeft(dicemesh) -> seconds of sibling animation left,
 * busy(dicemesh) -> seconds of DDB effects left, remove(dicemesh) -> false when nothing to remove }.
 */
export function installHoldSfx(dice3d, api) {
  if (holdInstalled) return;
  holdInstalled = true;
  class DdbHold extends DSN.DiceSFX {
    static id = HOLD_ID;
    // Shown in DSN's special effect list (every registered mode is); added automatically.
    static specialEffectName = "D&D Beyond: wait for animations (automatic)";

    async play() {
      this.started = performance.now();
      this.renderReady = true;
    }

    render() {
      if (!this.renderReady || this.destroyed) return;
      const now = performance.now();
      const age = (now - this.started) / 1000;
      const mesh = this.dicemesh;
      if (this.removing) {
        // A moment for triggers waiting on models; 6 s at most.
        const t = (now - this.removing) / 1000;
        if ((t > 0.3 && !(api.busy(mesh) > 0)) || t > 6) this.destroy();
        return;
      }
      if (!this.box?.throwEngine?.diceList?.includes(mesh) && !this.box?.persistentDiceList?.includes(mesh)) {
        // A new throw moved the die to the dead list before its removal: DDB's tray clears the last
        // roll as the next one starts, so the removal plays now. Otherwise its looping effects (Icy
        // Throne's snow) would run on beside the new dice until DSN clears the board.
        if (this.options.removal && mesh?.parent && api.remove(mesh)) this.removing = now;
        else this.destroy();
        return;
      }
      // A moment for triggers waiting on models; 20 s at most.
      if (this.options.hold && age < 20 && (age < 0.3 || api.timeLeft(mesh) > 0)) return;
      const config = dsnConfig();
      if (!this.options.removal || !config.hideAfterRoll || mesh.userData?.persistent) return this.destroy();
      if (age < config.timeBeforeHide / 1000) return;
      if (!api.remove(mesh)) return this.destroy();
      this.removing = now;
    }

    destroy() {
      this.destroyed = true;
    }
  }
  dice3d.addSFXMode(DdbHold);
}

/**
 * Adds the hold effect to a die's special effects (call on DSN's SPAWN event). hold: wait for its
 * sibling animations; removal: play its removal before DSN hides the roll.
 */
export function queueHold(dicemesh, { hold = false, removal = false } = {}) {
  if (!hold && !removal) return;
  const list = dicemesh.specialEffects ?? [];
  if (list.some((e) => e?.specialEffect === HOLD_ID)) return;
  // A new array: DSN's may be shared with the roll's notation data.
  dicemesh.specialEffects = [...list, { specialEffect: HOLD_ID, options: { hold, removal } }];
}
