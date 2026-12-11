import DDBEnricherData from "../data/DDBEnricherData";
import { itemCheck, itemUses, setItemCastCharges, setItemCastDetails } from "./_ItemActivities";
import { actionActivation } from "../data/ActivityShapes";

/**
 * Bag of Bounty (Wayfinder's Guide to Eberron): with the Mark of Hospitality, an action casts create
 * food and water from the bag (DDB's item spell or the cast read from the description), up to three
 * times a day (3 uses, all back at dawn; the parse read one). Finer food is a Charisma (cook's
 * utensils) check against the food quality's DC from the table, left for the GM; a failure gives a
 * sour meal.
 */
export default class BagOfBounty extends DDBEnricherData {

  static SPELL = "Create Food and Water";

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [itemCheck("Finer Food", {
      ability: "cha",
      // a Charisma check with cook's utensils, so proficiency with them applies
      skill: "cook",
      dc: "",
      activationType: "special",
      self: true,
      condition: "When you shape a finer meal than the bland fare: DC 10 modest, 13 comfortable, 15 wealthy, 18 aristocratic",
    })];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "3", [{ period: "dawn", type: "recoverAll" }]);
  }

  override async cleanup(): Promise<void> {
    const data = this.data as { system?: { activities?: Record<string, I5eActivity> } };
    setItemCastCharges(data, [{ spell: BagOfBounty.SPELL, charges: 1 }]);
    setItemCastDetails(data, {
      [BagOfBounty.SPELL]: { activation: actionActivation("Requires the Mark of Hospitality") },
    });
  }

}
