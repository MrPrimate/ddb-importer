import DDBEnricherData from "../data/DDBEnricherData";
import { itemCast, setItemCastCharges, shippedItemSpellNames } from "./_ItemActivities";

/**
 * Bell Branch (Tasha's Cauldron of Everything): a spellcasting focus with 3 charges regaining 1d3 at
 * dawn, as the official copy: a charge detects aberrations, celestials, constructs, elementals, fey,
 * fiends and undead within 60 feet (bonus action; the parser placed a 60 foot area), or casts
 * protection from evil and good (action).
 */
export default class BellBranch extends DDBEnricherData {

  static SPELL = "Protection from Evil and Good";

  override get activity(): IDDBActivityData {
    return {
      name: "Detect Presence",
      activationType: "bonus",
      activationCondition: "The bells ring softly if such creatures are present without total cover, their tone naming the types",
      addItemConsume: true,
      targetSelf: true,
      noTemplate: true,
      data: {
        target: {
          override: true,
          affects: { type: "self", count: "", choice: false, special: "" },
          template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "" },
        },
        range: { value: "60", units: "ft", special: "", override: true },
        duration: { value: "", units: "inst", special: "", override: true },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return shippedItemSpellNames(this).includes(BellBranch.SPELL)
      ? []
      : [itemCast(BellBranch.SPELL, { charges: 1 })];
  }

  /** The shipped cast spends a charge too. */
  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data, [{ spell: BellBranch.SPELL, charges: 1 }]);
  }

}
