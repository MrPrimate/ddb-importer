import DDBEnricherData from "../data/DDBEnricherData";
import { castFallbacks, dropCastFallbacks, itemCast, itemUses, setItemCastCharges, setItemCastDetails, shippedItemSpellNames } from "./_ItemActivities";

/**
 * Blade of the Wood and its sword records (Humblewood Campaign Setting): +1 (DDB's), 2 charges
 * regaining one at dawn (DDB's record leaves out the recovery), and a charge casts spike growth
 * (save DC 16) centred on yourself; you pass through the terrain unaffected.
 */
export default class BladeOfTheWood extends DDBEnricherData {

  static CASTS = [
    { spell: "Spike Growth", charges: 1, dc: 16 },
  ];

  // dnd5e's placement and the spell's own Perception check DC do not know either rule
  static CONDITION = "Centred on yourself; you can pass through the terrain unaffected; DC 16 to spot the thorns";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const shipped = shippedItemSpellNames(this);
    return [
      ...castFallbacks(BladeOfTheWood.CASTS.map((cast) => ({
        ...cast,
        condition: BladeOfTheWood.CONDITION,
      }))),
      ...BladeOfTheWood.CASTS.filter((cast) => !shipped.includes(cast.spell))
        .map((cast) => itemCast(cast.spell, { charges: cast.charges, dc: cast.dc })),
    ];
  }

  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data, BladeOfTheWood.CASTS);
    setItemCastDetails(this.data, {
      "Spike Growth": {
        range: { value: "", units: "self" },
        activation: { type: "action", value: 1, condition: BladeOfTheWood.CONDITION },
      },
    });
    dropCastFallbacks(this, BladeOfTheWood.CASTS.map((cast) => cast.spell));
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "2", [{ period: "dawn", type: "formula", formula: "1" }]);
  }

}
