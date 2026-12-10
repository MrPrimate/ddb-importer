import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration, selfRange } from "../data/ActivityShapes";

/**
 * Potion of Malice (Grim Hollow Campaign Guide): spores anger enemies within 10 feet, each making a
 * DC 10 Wisdom save or targeting the imbiber with its attacks for 1 minute, its weapon attacks made
 * with Disadvantage (DDB's effect covers every attack roll, spells included).
 */
export default class PotionOfMalice extends DDBEnricherData {

  static SPORES = "Drink";

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: PotionOfMalice.SPORES,
      activationCondition: "You give off spores that anger enemies within 10 feet",
      data: {
        range: selfRange(),
        target: {
          affects: { type: "enemy", count: "", choice: false, special: "" },
          template: { contiguous: false, type: "radius", size: "10", units: "ft", count: "1", width: "", height: "" },
          override: true,
          prompt: true,
        },
        save: { ability: ["wis"], dc: { calculation: "", formula: "10" } },
        duration: activityDuration({ units: "minute", value: "1" }),
      } as Partial<I5eActivity>,
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [{
      name: "Potion of Malice: Maddened",
      activityMatch: PotionOfMalice.SPORES,
      changes: [helper.disadvantageAttackChange("mwak"), helper.disadvantageAttackChange("rwak")],
      options: {
        transfer: false,
        durationSeconds: 60,
        description: "You must target the imbiber with your attacks, and your weapon attacks are made with Disadvantage.",
      },
    }];
  }

}
