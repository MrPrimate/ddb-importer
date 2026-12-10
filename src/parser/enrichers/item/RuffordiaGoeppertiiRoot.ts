import DDBEnricherData from "../data/DDBEnricherData";
import { itemHeal } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Ruffordia goeppertii Root (Dr Dhrolin's Dictionary of Dinosaurs): eating it gives Resistance to
 * Poison damage and Immunity to the Poisoned condition for 24 hours, and a Long Rest finished within
 * those 24 hours gives Temporary Hit Points equal to your Proficiency Bonus (Sound Sleeping, used
 * at the end of that rest). DDB's parse applied nothing.
 */
export default class RuffordiaGoeppertiiRoot extends DDBEnricherData {

  static EAT = "Eat the Roots";

  override get activity(): IDDBActivityData {
    return { name: RuffordiaGoeppertiiRoot.EAT };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemHeal("Sound Sleeping", DDBEnricherData.basicDamagePart({ customFormula: "@prof", types: ["temphp"], scalingMode: "none" }), {
        activationType: "longRest",
        condition: "You finish a Long Rest within 24 hours of eating the roots",
        selfTarget: true,
        data: { duration: instantDuration() } as Partial<I5eActivity>,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [{
      name: "Antiseptic",
      activityMatch: RuffordiaGoeppertiiRoot.EAT,
      options: { transfer: false, durationSeconds: 86400, description: "Resistance to Poison damage and Immunity to the Poisoned condition." },
      changes: [helper.damageResistanceChange("poison"), helper.conditionImmunityChange("poisoned")],
    }];
  }

}
