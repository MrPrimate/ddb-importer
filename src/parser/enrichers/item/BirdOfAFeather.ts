import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration, limitedUses } from "../data/ActivityShapes";

/**
 * Bird of a Feather (The Griffon's Saddlebag: Book One), the root and its Common and Uncommon records
 * (the name hint): a Magic action gives you a Fly Speed of 20 feet for 1 minute, with Concentration,
 * carrying up to 200 pounds (Fly, in place of DDB's always-on fly speed). Taking damage while flying
 * ends it and you fall. Its one use is never regained: the Common toy becomes nonmagical, the
 * Uncommon one works again after 1d4 hours (restore the use by hand).
 */
export default class BirdOfAFeather extends DDBEnricherData {

  static FLY = "Fly";

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return {
      name: BirdOfAFeather.FLY,
      activationType: "action",
      activationCondition: "While holding the toy. It carries up to 200 pounds; taking any damage while flying ends the effect and you start falling. Uncommon: it can be used again 1d4 hours after the effect ends",
      overrideActivation: true,
      noConsumeTargets: true,
      addActivityConsume: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        uses: limitedUses({ max: "1" }),
        duration: activityDuration({ units: "minute", value: "1", concentration: true }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Bird of a Feather: Flying",
      activityMatch: BirdOfAFeather.FLY,
      changes: [DDBEnricherData.ChangeHelper.upgradeChange("20", 20, "system.attributes.movement.speeds.fly")],
      options: {
        transfer: false,
        durationSeconds: 60,
        description: "A Fly Speed of 20 feet, carrying up to 200 pounds, until Concentration ends. Taking any damage while flying ends it.",
      },
    }];
  }

}
