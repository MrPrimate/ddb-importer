import DDBEnricherData from "../data/DDBEnricherData";
import { castFallbacks, dropCastFallbacks, itemActivity, itemCast, itemUses, setItemCastCharges, setItemCastDetails, shippedItemSpellNames } from "./_ItemActivities";

/**
 * Staff of Contaminated Power (Dungeons of Drakkenheim): a +2 quarterstaff (DDB's) with 20 charges
 * (DDB's) that come back only by resting in the Deep Haze (1 an hour) or touching a delerium crystal
 * to it (2d8 + 4, the crystal crumbling). An action and charges cast one of six Drakkenheim spells
 * with your DC and spellcasting ability, without the contamination they would give. Spending the
 * last charge gives 1d6 levels of contamination (tracked by hand).
 */
export default class StaffOfContaminatedPower extends DDBEnricherData {

  static NO_CONTAMINATION = "While holding the staff; casting it this way gives no contamination";

  static CASTS = [
    { spell: "Delerium Orb", charges: 1 },
    { spell: "Warp Bolt", charges: 2 },
    { spell: "Ride the Rifts", charges: 3 },
    { spell: "Delerium Blast", charges: 4 },
    { spell: "Conjure the Deep Haze", charges: 5 },
    { spell: "Ray of Contamination", charges: 6 },
  ];

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const shipped = shippedItemSpellNames(this);
    const regain = (name: string, condition: string, value: string) => itemActivity(name, DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
      activationCondition: condition,
      noConsumeTargets: false,
      addItemConsume: true,
      itemConsumeValue: value,
    });
    return [
      ...castFallbacks(StaffOfContaminatedPower.CASTS.map((cast) => ({
        ...cast,
        condition: StaffOfContaminatedPower.NO_CONTAMINATION,
      }))),
      ...StaffOfContaminatedPower.CASTS.filter((cast) => !shipped.includes(cast.spell)).map((cast) => itemCast(cast.spell, { charges: cast.charges })),
      regain("Recharge With Crystal", "Touch a delerium crystal to the staff; the crystal crumbles to dust", "-min(2d8 + 4, @item.uses.spent)"),
      regain("Rest in the Deep Haze", "Each hour the staff rests in the Deep Haze", "-min(1, @item.uses.spent)"),
      itemActivity("Last Charge", DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        activationCondition: "When you expend the last charge, you immediately gain this many levels of contamination",
        data: { roll: { formula: "1d6", prompt: false, visible: true, name: "Contamination Levels" } },
      }),
    ];
  }

  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data, StaffOfContaminatedPower.CASTS);
    // the spell's own text gives the caster contamination, so a linked cast says the staff spares it
    setItemCastDetails(this.data, Object.fromEntries(StaffOfContaminatedPower.CASTS.map((cast) => [
      cast.spell, { activation: { type: "action", value: 1, condition: StaffOfContaminatedPower.NO_CONTAMINATION } },
    ])));
    dropCastFallbacks(this, StaffOfContaminatedPower.CASTS.map((cast) => cast.spell));
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "20");
  }

}
