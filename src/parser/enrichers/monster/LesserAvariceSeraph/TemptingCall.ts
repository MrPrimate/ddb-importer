import DDBEnricherData from "../../data/DDBEnricherData";
import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { damagePatch, feetRange, specialActivation, targetPatch } from "../../data/ActivityShapes";

/**
 * Tempting Call: the first failed save deals no damage; the 2d8 psychic the parser put on it comes
 * with each failed repeat save, so it is a separate Repeat Failure Damage roll. Taking no actions
 * and the repeat save itself are by hand.
 */
export default class TemptingCall extends _MonsterFeatureSupport {

  override get activity(): IDDBActivityData {
    return {
      primaryOnly: true,
      data: {
        damage: damagePatch({ parts: [] }),
        // DDB's "withing 30 feet" hides the range from the parser
        range: feetRange(30),
        target: targetPatch({ type: "creature", count: "1" }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      this.extra("Repeat Failure Damage", "ddbTemptRepeat01", "damage", {
        generateDamage: true,
        damageParts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 8, type: "psychic" })],
        activationOverride: specialActivation("The target fails a repeat saving throw after the first failure."),
      }),
    ];
  }

}
