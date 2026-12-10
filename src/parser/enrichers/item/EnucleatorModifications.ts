import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemUses } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Enucleator Modifications (Where Evil Lives): Lord Syuul's enucleator has energy for three body
 * modifications, an hour each, on the item's 3 uses (no recovery). The parsed 10d10 necrotic is what
 * the subject takes if the work is interrupted, so it spends nothing. The five modifications stay in
 * the description.
 */
export default class EnucleatorModifications extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Interrupted Modification",
      noConsumeTargets: true,
      activationType: "special",
      activationCondition: "The hour-long modification is interrupted: the creature in the tank takes the damage and stays unmodified",
      overrideActivation: true,
      data: {
        range: { value: null, units: "spec", special: "", override: true },
        duration: instantDuration(),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Modify a Body", {
        activationType: "hour",
        condition: "Operated by a creature who can manifest a psionic power or is proficient in Arcana, the subject inside the tank: apply one permanent modification (each creature only once)",
        charges: "1",
        targetCreature: true,
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "3");
  }

}
