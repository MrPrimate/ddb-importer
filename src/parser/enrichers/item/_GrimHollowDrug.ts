import DDBEnricherData from "../data/DDBEnricherData";
import { itemProperty } from "./_ItemActivities";

/**
 * The Grim Hollow Campaign Guide's addictive drugs (Aether Blood, Full Moon Extract, Dreams Leaves):
 * a Consume utility linked to the dose's effect and to the addiction it can cause. Both are on the
 * one card because the last dose deletes the item, and dnd5e keeps a destroyed consumable's effects
 * applicable from its card but not its other activities. The drugs that ask for a Charisma save when
 * an addicted user takes another dose get a Craving save, made before the dose is consumed.
 *
 * abstract keeps the barrel builder from exporting it as an enricher.
 */
export default abstract class GrimHollowDrug extends DDBEnricherData {

  static CONSUME = "Consume";

  static CRAVING = "Craving";

  /** The dose's own effect: changes, statuses and how long it lasts. */
  abstract get doseEffect(): IDDBEffectHint;

  /** The addiction's effect, applied from the Consume card when the dose causes it. */
  abstract get addictionEffect(): IDDBEffectHint;

  /** The failed Craving save's effect; null for a drug without the save. */
  get cravingEffect(): IDDBEffectHint | null {
    return null;
  }

  /** When the addiction applies, for its effect description. */
  get addictionTrigger(): string {
    return "Apply when this dose is more than your Constitution modifier (minimum 1) safe doses.";
  }

  /** Effects applied by the Consume activity, beyond the dose and the addiction. */
  get extraDoseEffects(): IDDBEffectHint[] {
    return [];
  }

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: GrimHollowDrug.CONSUME,
      targetSelf: true,
      rangeSelf: true,
      noTemplate: true,
      // dnd5e stamps the activity's duration on applied effects without their own, which would end the
      // addiction with the dose; each dose effect carries its own duration
      data: { duration: { value: "", units: "inst", special: "", override: true } },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (!this.cravingEffect) return [];
    return [
      itemProperty(GrimHollowDrug.CRAVING, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["cha"], formula: "10" },
        condition: "While addicted, you consume another dose (it negates the addiction until you finish a Long Rest): make this save before using Consume",
        selfTarget: true,
        data: { duration: { value: "", units: "inst", special: "", override: true } },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const addiction = this.addictionEffect;
    const craving = this.cravingEffect;
    return [
      { activityMatch: GrimHollowDrug.CONSUME, ...this.doseEffect },
      ...this.extraDoseEffects.map((effect) => ({ activityMatch: GrimHollowDrug.CONSUME, ...effect })),
      {
        activityMatch: GrimHollowDrug.CONSUME,
        ...addiction,
        name: `${this.data.name}: Addicted`,
        options: {
          transfer: false,
          durationSeconds: null,
          expiry: null,
          ...addiction.options,
          description: `${addiction.options?.description ?? ""} ${this.addictionTrigger} The addiction lasts until you receive a Greater Restoration spell, or until you have not consumed ${this.data.name} for 30 days.`.trim(),
        },
      },
      ...(craving ? [{ activityMatch: GrimHollowDrug.CRAVING, ...craving }] : []),
    ];
  }

}
