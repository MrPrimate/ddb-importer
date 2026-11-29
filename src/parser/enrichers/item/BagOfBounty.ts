import DDBEnricherData from "../data/DDBEnricherData";
import { itemCast, itemCheck, itemUses, setItemCastCharges, setItemCastDetails, shippedItemSpellNames } from "./_ItemActivities";

/**
 * Bag of Bounty (Wayfinder's Guide to Eberron): with the Mark of Hospitality, an action casts create
 * food and water from the bag, up to three times a day (3 uses, all back at dawn; the parse read
 * one). Finer food is a Charisma (cook's utensils) check against
 * the food quality's DC from the table, left for the GM; a failure gives a sour meal.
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
    const check = itemCheck("Finer Food", {
      ability: "cha",
      // a Charisma check with cook's utensils, so proficiency with them applies
      skill: "cook",
      dc: "",
      activationType: "special",
      condition: "When you shape a finer meal than the bland fare: DC 10 modest, 13 comfortable, 15 wealthy, 18 aristocratic",
    });
    foundry.utils.setProperty(check, "build.targetOverride", { override: true, affects: { count: "", type: "self" }, template: {} });
    foundry.utils.setProperty(check, "overrides.data", {
      range: { value: null, units: "self", special: "", override: true },
      duration: { value: "", units: "inst", special: "", override: true },
    });
    return [
      ...(shippedItemSpellNames(this).includes(BagOfBounty.SPELL) ? [] : [itemCast(BagOfBounty.SPELL, { charges: 1 })]),
      check,
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "3", [{ period: "dawn", type: "recoverAll" }]);
  }

  override async cleanup(): Promise<void> {
    const data = this.data as { system?: { activities?: Record<string, I5eActivity> } };
    setItemCastCharges(data, [{ spell: BagOfBounty.SPELL, charges: 1 }]);
    setItemCastDetails(data, {
      [BagOfBounty.SPELL]: { activation: { type: "action", value: 1, condition: "Requires the Mark of Hospitality" } },
    });
  }

}
