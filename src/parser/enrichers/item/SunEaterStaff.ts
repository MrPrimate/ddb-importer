import DDBEnricherData from "../data/DDBEnricherData";
import { castFallbacks, dropCastFallbacks, itemCast, itemFeature, itemUses, setItemCastCharges, shippedItemSpellNames } from "./_ItemActivities";

/**
 * Sun Eater Staff (Where Evil Lives): a +2 quarterstaff with 10 charges regaining 1d6 + 4 at midnight
 * (DDB's, as a daily recovery). Charges cast acid arrow (2), blight (4), darkness (1), fog cloud (1)
 * or wall of force (5) with your own spell save DC (a Cast utility per spell stands in when the spell
 * is not in the compendium); a charge extinguishes lights within 120 feet, and a charge as a reaction
 * to fire damage grants fire immunity until the start of your next turn, against that damage too.
 */
export default class SunEaterStaff extends DDBEnricherData {

  static CASTS = [
    { spell: "Melf's Acid Arrow", charges: 2 },
    { spell: "Blight", charges: 4 },
    { spell: "Darkness", charges: 1 },
    { spell: "Fog Cloud", charges: 1 },
    { spell: "Wall of Force", charges: 5 },
  ];

  static IMMUNITY = "Fire Immunity";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const shipped = shippedItemSpellNames(this);
    return [
      ...castFallbacks(SunEaterStaff.CASTS),
      ...SunEaterStaff.CASTS.filter((cast) => !shipped.includes(cast.spell))
        .map((cast) => itemCast(cast.spell, { charges: cast.charges })),
      itemFeature("Consume Light", {
        activationType: "action",
        condition: "Extinguish any light sources of your choice that you can see",
        charges: "1",
        range: { value: "120", units: "ft" },
      }),
      itemFeature(SunEaterStaff.IMMUNITY, {
        activationType: "reaction",
        condition: "When you take fire damage while holding the staff: immunity to fire damage until the start of your next turn, including against the triggering effect",
        charges: "1",
        effects: true,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Sun Eater Staff: Fire Immunity",
        activityMatch: SunEaterStaff.IMMUNITY,
        options: { transfer: false, expiry: "sourceStart", description: "Immunity to fire damage until the start of your next turn." },
        changes: [DDBEnricherData.ChangeHelper.damageImmunityChange("fire")],
      },
    ];
  }

  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data, SunEaterStaff.CASTS);
    dropCastFallbacks(this, SunEaterStaff.CASTS.map((cast) => cast.spell));
  }

  override get override(): IDDBOverrideData {
    // DDB sends the item no limited use, so on a character import these are its only uses
    return itemUses(this, "10", [{ period: "day", type: "formula", formula: "1d6 + 4" }]);
  }

}
