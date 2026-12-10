import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Winged Helm of Wisdom (Northlands Worldbook), once per dawn: a Fly Speed of 60 feet for 1 hour,
 * descending 30 feet a round when it ends, and while it lasts you can maintain Concentration on two
 * spells at once (a concentration limit of 2).
 */
export default class WingedHelmOfWisdom extends DDBEnricherData {

  static WINGS = "Take Wing";

  override get activity(): IDDBActivityData {
    return {
      name: WingedHelmOfWisdom.WINGS,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: { duration: activityDuration({ units: "hour", value: "1" }) } as Partial<I5eActivity>,
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Winged Helm of Wisdom",
      activityMatch: WingedHelmOfWisdom.WINGS,
      changes: [
        DDBEnricherData.ChangeHelper.upgradeChange("60", 20, "system.attributes.movement.speeds.fly"),
        DDBEnricherData.ChangeHelper.upgradeChange("2", 20, "system.attributes.concentration.limit"),
      ],
      options: {
        transfer: false,
        durationSeconds: 3600,
        description: "A Fly Speed of 60 feet for 1 hour; if you are flying when it ends, you descend 30 feet per round until you land. While it lasts you can maintain Concentration on two spells at once; when it ends, end one of them.",
      },
    }];
  }

}
