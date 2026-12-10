import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Kagonesti Forest Shroud (Dragonlance: Shadow of the Dragon Queen): DDB's Advantage on Stealth checks
 * is kept. Forest Step: a bonus action teleport within 30 feet for the cloak's use per dawn, then
 * Advantage on your next attack roll before the end of the turn (a once effect on AC5e or midi, a
 * rule Advantage removed by hand otherwise).
 */
export default class KagonestiForestShroud extends DDBEnricherData {

  static STEP = "Forest Step";

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.TELEPORT;
  }

  override get activity(): IDDBActivityData {
    return {
      type: DDBEnricherData.ACTIVITY_TYPES.TELEPORT,
      name: KagonestiForestShroud.STEP,
      activationType: "bonus",
      activationCondition: "While wearing the cloak: to an unoccupied space you can see, with your equipment; then Advantage on your next attack roll this turn",
      addItemConsume: true,
      targetType: "self",
      noTemplate: true,
      data: {
        range: { value: "30", units: "ft", special: "", override: true },
        duration: instantDuration(),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [{
      name: "Forest Shroud: Advantage",
      activityMatch: KagonestiForestShroud.STEP,
      changes: [helper.ruleAdvantageChange("attack")],
      ac5eChanges: [helper.ac5eChange("once; 1", 20, "flags.automated-conditions-5e.attack.advantage")],
      daeSpecialDurations: ["1Attack"],
      options: {
        transfer: false,
        expiry: "turnEnd",
        description: "Advantage on your next attack roll before the end of this turn. Without AC5e or midi-qol, remove this effect after the attack.",
      },
    }];
  }

}
