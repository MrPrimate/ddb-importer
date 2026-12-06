import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";

/**
 * Owlbear Leather Armor (The Griffon's Saddlebag: Book Two): once per dawn (DDB's uses), when you
 * fail a Constitution saving throw against an effect from a hostile source while wearing it, you can
 * succeed instead. DDB parses the dawn use with no activity to spend it.
 */
export default class OwlbearLeatherArmor extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Owlbear Tenacity", {
        activationType: "special",
        condition: "While wearing the armor, you fail a Constitution saving throw against an effect from a hostile source: you succeed instead",
        charges: "1",
      }),
    ];
  }

}
