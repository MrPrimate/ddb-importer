import DDBEnricherData from "../data/DDBEnricherData";
import { itemCheck, itemUses } from "./_ItemActivities";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Funeral Mask (Grim Hollow Campaign Guide): once per dawn a Magic action alters your appearance for
 * 8 hours, as disguise self. A creature within 5 feet can take a Study action for a DC 20
 * Intelligence (Investigation) check to see through it. With at least Stage 1 of the Lich
 * Transformation you also have +2 to Armor Class while disguised (an applied effect to take only
 * then).
 */
export default class FuneralMask extends DDBEnricherData {

  static DISGUISE = "Alter Appearance";

  override get activity(): IDDBActivityData {
    return {
      name: FuneralMask.DISGUISE,
      activationType: "action",
      overrideActivation: true,
      addItemConsume: true,
      targetSelf: true,
      rangeSelf: true,
      noTemplate: true,
      data: { duration: activityDuration({ units: "hour", value: "8" }) },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemCheck("Discern True Appearance", {
        ability: "int",
        skill: "inv",
        dc: "20",
        condition: "A creature within 5 feet of you takes a Study action to discern your true appearance",
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1", [{ period: "dawn", type: "recoverAll" }]);
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Funeral Mask: Lich Guise",
      activityMatch: FuneralMask.DISGUISE,
      changes: [DDBEnricherData.ChangeHelper.unsignedAddChange("2", 20, "system.attributes.ac.bonus")],
      options: {
        transfer: false,
        durationSeconds: 28800,
        description: "Apply only if you have reached at least Stage 1 of the Lich Transformation: +2 bonus to Armor Class while your appearance is disguised by the mask.",
      },
    }];
  }

}
