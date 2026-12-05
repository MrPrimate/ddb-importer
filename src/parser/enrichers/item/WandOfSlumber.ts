import DDBEnricherData from "../data/DDBEnricherData";
import { itemCast, itemUses, shippedItemSpellNames } from "./_ItemActivities";
import { lastChargeCheck } from "./_LastChargeCheck";

/**
 * Wand of Slumber (Arcana Unleashed): DDB's 7 charges (1d6 + 1 back at dawn) and its Sleep and
 * Catnap casts, plus the d20 rolled after the last charge is spent (on a 1 the wand crumbles), as
 * the official wand. The description's table of spells is missing from DDB's text, so when DDB ships
 * no item spells Sleep (1 charge, DC 15) and Catnap (3 charges) are built here at their base levels.
 */
export default class WandOfSlumber extends DDBEnricherData {

  static SPELLS = [
    { spell: "Sleep", charges: 1, dc: 15, level: 1 },
    { spell: "Catnap", charges: 3, level: 3 },
  ];

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const shipped = shippedItemSpellNames(this);
    return [
      ...WandOfSlumber.SPELLS
        .filter(({ spell }) => !shipped.includes(spell))
        .map(({ spell, ...options }) => itemCast(spell, options)),
      lastChargeCheck(),
    ];
  }

  // DDB's charges, kept spent across a re-import
  override get override(): IDDBOverrideData {
    return itemUses(this, "7", [{ period: "dawn", type: "formula", formula: "1d6 + 1" }]);
  }

}
