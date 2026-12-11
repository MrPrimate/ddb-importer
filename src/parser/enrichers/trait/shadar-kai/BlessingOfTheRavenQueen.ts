import DDBEnricherData from "../../data/DDBEnricherData";
import { feetRange, targetPatch } from "../../data/ActivityShapes";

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
        target: targetPatch({
          type: "self",
          count: "1",
          prompt: false,
          override: true,
        }),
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
