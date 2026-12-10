import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Fan (Obojima: Tales from the Tall Grass): when you're hit by a ranged weapon attack, your Reaction
 * reduces the damage by your Dexterity modifier. The weapon attack stands; Deflect rolls the
 * reduction.
 */
export default class Fan extends DDBEnricherData {

  static DEFLECT = "Deflect";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity(Fan.DEFLECT, DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        data: {
          roll: { formula: "@abilities.dex.mod", name: "Damage Reduced", prompt: false, visible: true },
          duration: instantDuration(),
        } as Partial<I5eActivity>,
      }, {
        activationOverride: { type: "reaction", value: 1, condition: "When you're hit by a ranged weapon attack while wielding the fan" },
      }),
    ];
  }

}
