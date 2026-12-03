import DDBEnricherData from "../data/DDBEnricherData";
import {
  castFallbacks, dropCastFallbacks, itemCast, itemUses, setItemCastCharges, setItemCastUses, shippedItemSpellNames,
} from "./_ItemActivities";
import { lastChargeCheck } from "./_LastChargeCheck";

/**
 * Staff of Radiance (Book of Ebon Tides): radiant resistance while held (DDB's modifier). Its 10
 * charges cast burning radiance (4), daylight (2), searing sun (3) or sunburst (5) with your own spell
 * save DC, and douse light and light for free (a Cast utility per spell stands in when the spell is not
 * in the compendium). It regains 1d6 + 4 at dawn; spending the last charge risks the staff on a d20.
 */
export default class StaffOfRadiance extends DDBEnricherData {

  static CASTS = [
    { spell: "Burning Radiance", charges: 4 },
    { spell: "Daylight", charges: 2 },
    { spell: "Searing Sun", charges: 3 },
    { spell: "Sunburst", charges: 5 },
    { spell: "Douse Light", charges: 0 },
    { spell: "Light", charges: 0 },
  ];

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const shipped = shippedItemSpellNames(this);
    return [
      ...castFallbacks(StaffOfRadiance.CASTS),
      ...StaffOfRadiance.CASTS.filter((cast) => !shipped.includes(cast.spell))
        .map((cast) => itemCast(cast.spell, { charges: cast.charges })),
      lastChargeCheck(),
    ];
  }

  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data, StaffOfRadiance.CASTS.filter((cast) => cast.charges > 0));
    // a free cast DDB ships comes with the item-spell path's charge cost
    setItemCastUses(this.data, { unlimited: StaffOfRadiance.CASTS.filter((cast) => cast.charges === 0).map((cast) => cast.spell) });
    dropCastFallbacks(this, StaffOfRadiance.CASTS.map((cast) => cast.spell));
  }

  override get override(): IDDBOverrideData {
    // DDB sends the item no limited use, so on a character import these are its only uses
    return itemUses(this, "10", [{ period: "dawn", type: "formula", formula: "1d6 + 4" }]);
  }

}
