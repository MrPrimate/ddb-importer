import { itemFeature } from "./_ItemActivities";
import _SimpleUtility from "./_SimpleUtility";

/**
 * Gloves of Storing (Exploring Eberron): a Bonus Action stores a held object of 20 pounds or less in
 * a glove's extradimensional space (one object per glove), and another summons it back into your
 * empty hand. The gate a Bag of Holding opens is described. DDB's parse placed a 10-foot area (the
 * gate's) on the storing action.
 */
export default class GlovesOfStoring extends _SimpleUtility {

  get utilityName(): string {
    return "Store Object";
  }

  get utilityActivation(): { type: TActivationCost; condition: string } {
    return { type: "bonus", condition: "While wearing the gloves: store a held object that weighs no more than 20 pounds and can be held in one hand; each glove holds one object" };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Retrieve Object", {
        activationType: "bonus",
        condition: "Summon a stored object back into your empty hand",
      }),
    ];
  }

}
