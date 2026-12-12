import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, activitySave, damagePatch } from "../data/ActivityShapes";

/** One effect of a curse: the initial effect of either save result, or a stage. */
interface ICurseEffect {
  name: string;
  description: string;
  statuses?: string[];
  durationSeconds?: number | null;
  expiry?: T5eEffectExpiry;
  changes?: IActiveEffectChangeData[];
  midiChanges?: IActiveEffectChangeData[];
  ac5eChanges?: IAC5eActiveEffectChangeData[];
  daeSpecialDurations?: TDAEOnlySpecialDuration[];
}

const TARGET: I5eActivityTarget = { override: true, affects: { count: "1", type: "creature", choice: false, special: "" }, template: {} };

/**
 * The Grim Hollow staged curses. Cast is the save: a failure takes `failDamage` and is cursed (the
 * curse effect, with no duration, plus any `failEffects`); a success takes `successDamage` from the
 * slot-free Successful Save Damage (DDB rolls every damage of the spell together), which also applies
 * any `successEffects`, so nothing on the Cast card belongs to the other result. Curse Advances, used
 * when the curse's trigger or a later stage happens, offers one effect per stage; stages build on
 * each other, so each use adds one, beside the earlier. Where an activity offers alternatives midi
 * is told to ask for one (`chooseEffects`). The Culmination (the creature becomes a monster) is the
 * GM's.
 */
export default abstract class GrimHollowCurse extends DDBEnricherData {

  abstract get saveAbility(): string;

  abstract get failDamage(): I5eDamagePart;

  abstract get successDamage(): I5eDamagePart;

  /** the triggering event that advances the curse to Stage 1 */
  abstract get trigger(): string;

  /** Stage 1, 2 and 3 */
  abstract get stages(): [ICurseEffect, ICurseEffect, ICurseEffect];

  /** the monster the cursed creature becomes */
  abstract get culmination(): string;

  get failEffects(): ICurseEffect[] {
    return [];
  }

  get successEffects(): ICurseEffect[] {
    return [];
  }

  /** a slot-free damage roll the successful save effect repeats, such as 1d6 at the start of each turn */
  get successTurnDamage(): I5eDamagePart | null {
    return null;
  }

  static damage(number: number, denomination: number, type: string): I5eDamagePart {
    return DDBEnricherData.basicDamagePart({ number, denomination, type, scalingMode: "none", scalingNumber: null });
  }

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        sort: 1,
        target: TARGET,
        save: activitySave({ ability: [this.saveAbility], calculation: "spellcasting" }),
        damage: damagePatch({ onSave: "none", parts: [this.failDamage] }),
      },
    };
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const turnDamage = this.successTurnDamage;
    return [
      slotFreeActivity({
        name: "Successful Save Damage",
        type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "The target succeeds on the saving throw",
        }),
        target: TARGET,
        build: { noeffect: this.successEffects.length === 0, generateDamage: true, damageParts: [this.successDamage] },
        overrides: { data: { sort: 2, ...(this.successEffects.length > 1 ? { midiProperties: { chooseEffects: true } } : {}) } },
      }),
      ...(turnDamage
        ? [slotFreeActivity({
          name: "Turn Start Damage",
          type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
          activation: activityActivation({
            type: "special",
            value: 1,
            condition: "At the start of each of the target's turns for 1 minute after a successful save",
          }),
          target: TARGET,
          build: { noeffect: true, generateDamage: true, damageParts: [turnDamage] },
          overrides: { data: { sort: 3 } },
        })]
        : []),
      slotFreeActivity({
        name: "Curse Advances",
        type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: `The curse advances a stage. Stage 1: ${this.trigger}`,
        }),
        target: TARGET,
        overrides: { data: { sort: 4, midiProperties: { chooseEffects: true } } },
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  #hint(effect: ICurseEffect, activityMatch: string): IDDBEffectHint {
    return {
      name: effect.name,
      activityMatch,
      ...(effect.daeSpecialDurations ? { daeSpecialDurations: effect.daeSpecialDurations } : {}),
      ...(effect.statuses ? { statuses: effect.statuses } : {}),
      options: {
        durationSeconds: effect.durationSeconds ?? null,
        // without one, the description parse would give every effect a save result's expiry
        expiry: effect.expiry ?? null,
        description: effect.description,
      },
      // a curse's changes read the cursed creature's data (Ravenous Hunger's level): DAE's legacy
      // application mode would fill @ from the caster
      data: { flags: { dae: { applicationMode: "dnd5e" } } },
      ...(effect.changes ? { changes: effect.changes } : {}),
      ...(effect.midiChanges ? { midiChanges: effect.midiChanges } : {}),
      ...(effect.ac5eChanges ? { ac5eChanges: effect.ac5eChanges } : {}),
    };
  }

  override get effects(): IDDBEffectHint[] {
    const name = this.data.name;
    return [
      this.#hint({
        // named apart from the spell, so no effect name is the start of another
        name: `${name}: Cursed`,
        description: `You are cursed. Triggering event: ${this.trigger}, the curse advances to Stage 1. Culmination: you twist into a deformed figure and become ${this.culmination}.`,
      }, "Cast"),
      ...this.failEffects.map((effect) => this.#hint(effect, "Cast")),
      ...this.successEffects.map((effect) => this.#hint(effect, "Successful Save Damage")),
      ...this.stages.map((stage) => this.#hint(stage, "Curse Advances")),
    ];
  }

}
