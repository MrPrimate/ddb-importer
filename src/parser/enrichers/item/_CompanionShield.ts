import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { activityDuration } from "../data/ActivityShapes";

/**
 * The Book of Ebon Tides companion shields (crows, otters): the command word summons animals that
 * scout, warn you and keep watch for up to 12 hours without fighting; the shield can't summon again
 * until food is left on it during a short rest (its own use, back on a short rest). While holding it
 * you can speak with those animals.
 */
export default abstract class CompanionShield extends DDBEnricherData {

  /** The summon's name ("Summon Ravens"). */
  abstract get summonName(): string;

  /** What comes and what food recharges it. */
  abstract get summonCondition(): string;

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature(this.summonName, {
        activationType: "action",
        condition: this.summonCondition,
        period: "sr",
        duration: activityDuration({ units: "hour", value: "12" }),
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true };
  }

}
