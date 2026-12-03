import SoulbinderItem from "./_SoulbinderItem";
import { castFallbacks, dropCastFallbacks, itemCast, itemUses, setItemCastCharges, shippedItemSpellNames } from "./_ItemActivities";

/**
 * Crown of Majesty, a Soulbinder's item (Flee, Mortals!): psychic resistance and immunity to
 * Charmed and Frightened (DDB's), 3 charges regaining 1d3 at dawn (DDB's), an action and a charge
 * cast command or charm person (save DC 18), and the Soulbinder curse.
 */
export default class CrownOfMajesty extends SoulbinderItem {

  static CASTS = [
    { spell: "Command", charges: 1, dc: 18 },
    { spell: "Charm Person", charges: 1, dc: 18 },
  ];

  override get soulbinderActivities(): IDDBAdditionalActivity[] {
    const shipped = shippedItemSpellNames(this);
    return [
      ...castFallbacks(CrownOfMajesty.CASTS.map((cast) => ({ ...cast, condition: "While wearing the crown" }))),
      ...CrownOfMajesty.CASTS.filter((cast) => !shipped.includes(cast.spell))
        .map((cast) => itemCast(cast.spell, { charges: cast.charges, dc: cast.dc })),
    ];
  }

  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data, CrownOfMajesty.CASTS);
    dropCastFallbacks(this, CrownOfMajesty.CASTS.map((cast) => cast.spell));
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "3", [{ period: "dawn", type: "formula", formula: "1d3" }]);
  }

}
