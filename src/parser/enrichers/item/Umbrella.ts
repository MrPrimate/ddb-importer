import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Umbrella (Obojima: Tales from the Tall Grass): when you take falling damage while wielding it, you
 * can use your Reaction to reduce the damage by twice your proficiency bonus. Break Fall is that
 * Reaction, rolling the reduction to subtract by hand.
 */
export default class Umbrella extends DDBEnricherData {

  static BREAK_FALL = "Break Fall";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity(Umbrella.BREAK_FALL, DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        data: {
          roll: { formula: "2 * @prof", name: "Damage Reduced", prompt: false, visible: true },
          duration: instantDuration(),
        } as Partial<I5eActivity>,
      }, {
        activationOverride: { type: "reaction", value: 1, condition: "When you take falling damage while wielding the umbrella" },
      }),
    ];
  }

}
