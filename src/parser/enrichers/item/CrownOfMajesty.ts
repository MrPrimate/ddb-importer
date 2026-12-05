import SoulbinderItem from "./_SoulbinderItem";
import { castFallbacks, dropCastFallbacks, itemUses, setItemCastCharges } from "./_ItemActivities";

/**
 * Crown of Majesty, a Soulbinder's item (Flee, Mortals!): psychic resistance and immunity to
 * Charmed and Frightened (DDB's), 3 charges regaining 1d3 at dawn (DDB's), an action and a charge
 * cast command or charm person (save DC 18; DDB's item spells or the casts read from the
 * description), and the Soulbinder curse.
 */
export default class CrownOfMajesty extends SoulbinderItem {

  static CASTS = [
    { spell: "Command", charges: 1, dc: 18 },
    { spell: "Charm Person", charges: 1, dc: 18 },
  ];

  override get soulbinderActivities(): IDDBAdditionalActivity[] {
    return castFallbacks(CrownOfMajesty.CASTS.map((cast) => ({ ...cast, condition: "While wearing the crown" })));
  }

  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data, CrownOfMajesty.CASTS);
    dropCastFallbacks(this, CrownOfMajesty.CASTS.map((cast) => cast.spell));
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "3", [{ period: "dawn", type: "formula", formula: "1d3" }]);
  }

}
