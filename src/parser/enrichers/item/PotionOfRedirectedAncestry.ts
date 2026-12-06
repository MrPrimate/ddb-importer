import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";

/**
 * Potion of Redirected Ancestry (Dr Dhrolin's Dictionary of Dinosaurs), filed by DDB as a trinket:
 * drinking it gives you the appearance and species traits of a humanoid species you share a common
 * ancestor with for 1 hour (DDB's utility; the species swap is by hand), permanently if a second
 * potion is drunk during it. Drinking spends the one use: trinkets keep a spent use rather than
 * spending their quantity.
 */
export default class PotionOfRedirectedAncestry extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Drink",
      addItemConsume: true,
    };
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1");
  }

}
