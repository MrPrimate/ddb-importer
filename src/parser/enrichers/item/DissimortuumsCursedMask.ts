import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration, damagePatch } from "../data/ActivityShapes";

/**
 * Dissimortuum's Cursed Mask (Tome of Beasts 1): a humanoid or giant who dons it takes DDB's 2d6
 * necrotic whatever happens, and on a failed DC 15 Wisdom save is slowly dominated by the mask for
 * about a week. The parse aimed the save at another creature and left its damage outcome blank,
 * which dnd5e reads as half.
 */
export default class DissimortuumsCursedMask extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Don the Mask",
      primaryOnly: true,
      activationType: "special",
      activationCondition: "When a humanoid or giant dons the mask; a failed save leaves it dominated by the mask for about a week",
      overrideActivation: true,
      targetSelf: true,
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: activityDuration({ units: "day", value: "7" }),
        damage: damagePatch({ onSave: "full" }),
      },
    };
  }

}
