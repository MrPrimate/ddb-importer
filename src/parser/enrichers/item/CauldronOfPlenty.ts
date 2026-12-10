import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Cauldron of Plenty (Icewind Dale: Rime of the Frostmaiden): water poured in and stirred for 1
 * minute becomes a hot stew, a meal for four people per gallon. Three uses, all regained at dawn.
 */
export default class CauldronOfPlenty extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Make Stew",
      activationType: "minute",
      activationValue: 1,
      activationCondition: "Stir water poured into the cauldron: one nourishing meal for up to four people per gallon",
      addItemConsume: true,
      data: {
        duration: instantDuration(),
      },
    };
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "3", [{ period: "dawn", type: "recoverAll", formula: "" }]);
  }

}
