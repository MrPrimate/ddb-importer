import DDBEnricherData from "../data/DDBEnricherData";
import { itemCast, itemUses, setItemCastCharges, shippedItemSpellNames } from "./_ItemActivities";

/**
 * Topaz Annihilator (Fizban's Treasury of Dragons): a musket that needs no ammunition (the topaz
 * scale in it; DDB's firearm base left the ammunition property and a bullet type), 2d6 necrotic
 * (DDB's base damage), reducing a creature or object at 0 hit points to dust; and disintegrate
 * (DC 18) once per dawn on the item's use, as an action while it is on your person.
 */
export default class TopazAnnihilator extends DDBEnricherData {

  static SPELL = "Disintegrate";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return shippedItemSpellNames(this).includes(TopazAnnihilator.SPELL)
      ? []
      : [itemCast(TopazAnnihilator.SPELL, { charges: 1, dc: 18 })];
  }

  override get override(): IDDBOverrideData {
    return {
      ...itemUses(this, "1", [{ period: "dawn", type: "recoverAll", formula: "" }]),
      func: ({ enricher }) => {
        const system = enricher.data.system as { properties?: string[]; ammunition?: { type?: string } };
        system.properties = (system.properties ?? []).filter((property) => property !== "amm");
        if (system.ammunition) system.ammunition.type = "";
      },
    };
  }

  /** The cast, built or shipped, spends the daily use at DC 18. */
  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data, [{ spell: TopazAnnihilator.SPELL, charges: 1, dc: 18 }]);
  }

}
