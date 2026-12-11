import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity } from "./_ItemActivities";
import { activityActivation, instantDuration } from "../data/ActivityShapes";

/**
 * Living Armor (every armor record): +1 AC and necrotic, poison and psychic resistance (DDB's
 * modifiers). Immediately after any long rest you feed it half your remaining Hit Dice (rounded up)
 * or take 1 level of exhaustion: Feed the Armor is a long rest activity spending them, smallest
 * first; the exhaustion instead is by hand.
 */
export default class LivingArmor extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity("Feed the Armor", DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        noConsumeTargets: false,
        additionalConsumptionTargets: [
          { type: "hitDice", target: "smallest", value: "ceil(@attributes.hd.value / 2)", scaling: { mode: "", formula: "" } },
        ],
        data: { duration: instantDuration() },
      }, {
        activationOverride: activityActivation({
          type: "longRest",
          condition: "Immediately after you finish a long rest: feed it half your remaining Hit Dice (round up), or take 1 level of exhaustion instead",
        }),
      }),
    ];
  }

}
