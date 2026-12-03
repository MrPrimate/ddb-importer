import DDBEnricherData from "../data/DDBEnricherData";
import {
  castFallbacks, dropCastFallbacks, itemCast, itemUses, setItemCastCharges, setItemCastUses, shippedItemSpellNames,
} from "./_ItemActivities";
import { lastChargeCheck } from "./_LastChargeCheck";

/**
 * Staff of the Void (Book of Ebon Tides): psychic resistance while held (DDB's modifier). Its 10
 * charges cast life drain (5), living shadows (4), maddening whispers (2) or void strike (3) with your
 * own spell save DC, and word of misfortune for free (a Cast utility per spell stands in when the spell
 * is not in the compendium). It regains 1d6 + 4 at midnight (a daily recovery); spending the last
 * charge risks the staff on a d20.
 */
export default class StaffOfTheVoid extends DDBEnricherData {

  static CASTS = [
    { spell: "Life Drain", charges: 5 },
    { spell: "Living Shadows", charges: 4 },
    { spell: "Maddening Whispers", charges: 2 },
    { spell: "Void Strike", charges: 3 },
    { spell: "Word of Misfortune", charges: 0 },
  ];

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const shipped = shippedItemSpellNames(this);
    return [
      ...castFallbacks(StaffOfTheVoid.CASTS),
      ...StaffOfTheVoid.CASTS.filter((cast) => !shipped.includes(cast.spell))
        .map((cast) => itemCast(cast.spell, { charges: cast.charges })),
      lastChargeCheck(),
    ];
  }

  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data, StaffOfTheVoid.CASTS.filter((cast) => cast.charges > 0));
    // a free cast DDB ships comes with the item-spell path's charge cost
    setItemCastUses(this.data, { unlimited: StaffOfTheVoid.CASTS.filter((cast) => cast.charges === 0).map((cast) => cast.spell) });
    dropCastFallbacks(this, StaffOfTheVoid.CASTS.map((cast) => cast.spell));
  }

  override get override(): IDDBOverrideData {
    // DDB sends the item no limited use, so on a character import these are its only uses
    return itemUses(this, "10", [{ period: "day", type: "formula", formula: "1d6 + 4" }]);
  }

}
