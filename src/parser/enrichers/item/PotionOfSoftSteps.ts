import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Potion of Soft Steps (Obojima: Tales from the Tall Grass): for 10 minutes a +2 bonus to Dexterity
 * (Stealth) checks, and you leave no tracks (DDB's effect gave the bonus to every Dexterity check).
 */
export default class PotionOfSoftSteps extends DDBEnricherData {

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Drink",
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: activityDuration({ units: "minute", value: "10" }),
      } as Partial<I5eActivity>,
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Potion of Soft Steps",
        changes: [
          helper.unsignedAddChange("2", 20, "system.skills.ste.roll.bonus"),
        ],
        options: { transfer: false, durationSeconds: 600, description: "You float an inch off the ground: +2 to Dexterity (Stealth) checks, and you leave no discernible tracks." },
      },
    ];
  }

}
