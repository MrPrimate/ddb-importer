import DDBEnricherData from "../data/DDBEnricherData";
import { dosedCreatureBuild, hitPointMaximumLoss, selfNecrotic } from "./_Contamination";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Aqua Expurgo (Dungeons of Drakkenheim): an action administers it to yourself or a willing
 * creature, protecting it from contamination for 6 hours: three times it can turn a failed save
 * against contamination into a success. When the third use ends it, the creature takes 3d6
 * necrotic, is Incapacitated for 1 minute and loses as much Hit Point maximum until a long rest; those
 * follow-ups target the protected creature, which need not be the one who administered it.
 */
export default class AquaExpurgo extends DDBEnricherData {

  static EXPIRY = "Protection Expires";

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Administer",
      activationType: "action",
      activationCondition: "You or a willing creature",
      targetType: "creature",
      targetCount: 1,
      rangeType: "touch",
      overrideTarget: true,
      overrideRange: true,
      noTemplate: true,
      removeDamageParts: true,
      data: {
        duration: activityDuration({ units: "hour", value: "6" }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      selfNecrotic(
        AquaExpurgo.EXPIRY,
        DDBEnricherData.basicDamagePart({ number: 3, denomination: 6, types: ["necrotic"] }),
        "When the third failed save turned into a success ends the protection: target the protected creature and remove its Aqua Expurgo effect",
        { noeffect: false },
        { build: dosedCreatureBuild() },
      ),
      hitPointMaximumLoss("After taking the Protection Expires damage; the creature dies if its Hit Point maximum reaches 0", dosedCreatureBuild()),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Aqua Expurgo",
        activityMatch: "Administer",
        options: {
          transfer: false,
          durationSeconds: 21600,
          description: "For 6 hours, when you fail a saving throw against an effect that would give you one or more levels of contamination, you can choose to succeed instead. After the third time, the protection ends: use Protection Expires.",
        },
      },
      {
        name: "Aqua Expurgo: Retching",
        activityMatch: AquaExpurgo.EXPIRY,
        statuses: ["Incapacitated"],
        options: { transfer: false, durationSeconds: 60, description: "Incapacitated for 1 minute while you violently retch corrupt bile." },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return { spendOwnQuantity: true };
  }

}
