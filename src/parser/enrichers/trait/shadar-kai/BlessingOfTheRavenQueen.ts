import DDBEnricherData from "../../data/DDBEnricherData";
import { feetRange } from "../../data/ActivityShapes";

export default class BlessingOfTheRavenQueen extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.TELEPORT;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Teleport",
      targetSelf: true,
      activationType: "bonus",
      overrideActivation: true,
      data: {
        range: feetRange("30"),
        target: {
          override: true,
          prompt: false,
          affects: {
            count: "1",
            type: "self",
          },
          template: {},
        },
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Blessing of the Raven Queen: Resistance",
        changes: [
          DDBEnricherData.ChangeHelper.addChange("ALL", 20, "system.traits.dr.value"),
        ],
        options: {
          expiry: "sourceStart",
        },
        activityMatch: "Teleport",
      },
    ];
  }

}
