import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Barricade Shield (The Griffon's Saddlebag: Book One): once per dawn (DDB's use), a Magic action
 * plants and expands it up to 15 feet each way for up to 1 minute (Expand), a nonmagical object of AC
 * 14 and 40 hit points. While you hold it expanded your Speed is 0 and you have Disadvantage on
 * Dexterity checks and saves (the effect). It reverts if reduced to 0 hit points or moved, or as a
 * bonus action.
 */
export default class BarricadeShield extends DDBEnricherData {

  static EXPAND = "Expand";

  override get activity(): IDDBActivityData {
    return {
      name: BarricadeShield.EXPAND,
      activationType: "action",
      activationCondition: "Plant the Shield on the ground: it stretches up to 15 feet in either direction, fitting an enclosed space. The expanded Shield is a nonmagical object with AC 14 and 40 Hit Points; it reverts early if reduced to 0 Hit Points or moved, or as a Bonus Action while you hold it",
      overrideActivation: true,
      targetType: "self",
      rangeSelf: true,
      data: {
        duration: activityDuration({ units: "minute", value: "1" }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [{
      name: "Barricade Shield: Holding the Barricade",
      activityMatch: BarricadeShield.EXPAND,
      changes: [
        ...helper.speedCapChanges(0),
        helper.disadvantageAbilityCheckChange("dex"),
        helper.disadvantageAbilitySaveChange("dex"),
      ],
      options: {
        transfer: false,
        durationSeconds: 60,
        description: "While you hold the expanded Shield in place, your Speed is 0 and you have Disadvantage on Dexterity checks and Dexterity saving throws.",
      },
    }];
  }

}
