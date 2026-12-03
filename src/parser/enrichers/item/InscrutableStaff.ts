import DDBEnricherData from "../data/DDBEnricherData";
import SealOfDrakkenheim from "./_SealOfDrakkenheim";
import { castFallbacks, dropCastFallbacks, itemActivity, itemCast, itemUses, setItemCastCharges, setItemCastDetails, setItemCastUses, shippedItemSpellNames } from "./_ItemActivities";

/**
 * Inscrutable Staff, a Seal of Drakkenheim (Dungeons of Drakkenheim): a +2 quarterstaff giving +2
 * to spell attacks and spell save DCs (DDB's), with 20 charges regaining 2d10 at dawn (DDB's). An
 * action casts a spell for charges, or one of six spells for none, with your DC and spellcasting
 * ability. Spending the last charge rolls a d20: a 1 triggers an arcane anomaly, a 20 regains 1d10
 * charges. Crown Authority's rebuke comes from the Seal base.
 */
export default class InscrutableStaff extends SealOfDrakkenheim {

  static CASTS = [
    { spell: "Haste", charges: 3 },
    { spell: "Slow", charges: 3 },
    { spell: "Arcane Eye", charges: 4 },
    { spell: "Dimension Door", charges: 4 },
    { spell: "Bigby's Hand", charges: 5 },
    { spell: "Wall of Force", charges: 5 },
    { spell: "Disintegrate", charges: 6 },
    { spell: "Reverse Gravity", charges: 7 },
    { spell: "Maze", charges: 8 },
    { spell: "Detect Magic", charges: 0 },
    { spell: "Tenser's Floating Disk", charges: 0 },
    { spell: "Mage Armor", charges: 0 },
    { spell: "Mending", charges: 0 },
    { spell: "Message", charges: 0 },
    { spell: "Misty Step", charges: 0 },
  ];

  static LAST_CHARGE = "Last Charge Check";

  override get sealActivities(): IDDBAdditionalActivity[] {
    const shipped = shippedItemSpellNames(this);
    return [
      ...castFallbacks(InscrutableStaff.CASTS.map((cast) => ({ ...cast, condition: "While holding the staff" }))),
      ...InscrutableStaff.CASTS.filter((cast) => !shipped.includes(cast.spell)).map((cast) => itemCast(cast.spell, { charges: cast.charges })),
      itemActivity(InscrutableStaff.LAST_CHARGE, DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        activationCondition: "After spending the last charge: on a 1 the staff triggers an arcane anomaly; on a 20 it regains 1d10 charges (Regain Charges)",
        data: { roll: { formula: "1d20", prompt: false, visible: true, name: "Last Charge" }, duration: { value: "", units: "inst", special: "", override: true } },
      }),
      itemActivity("Regain Charges", DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        activationCondition: "On a 20 on the Last Charge Check",
        noConsumeTargets: false,
        addItemConsume: true,
        itemConsumeValue: "-min(1d10, @item.uses.spent)",
        data: { duration: { value: "", units: "inst", special: "", override: true } },
      }),
    ];
  }

  // the parse gives the staff's attack DDB's 24-hour duration
  override get activity(): IDDBActivityData {
    return { data: { duration: { value: "", units: "inst", special: "", override: true } } };
  }

  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data, InscrutableStaff.CASTS.filter((cast) => cast.charges > 0));
    setItemCastUses(this.data, { unlimited: InscrutableStaff.CASTS.filter((cast) => cast.charges === 0).map((cast) => cast.spell) });
    // every spell takes the staff's action, Misty Step's bonus action included
    setItemCastDetails(this.data, Object.fromEntries(InscrutableStaff.CASTS.map((cast) => [cast.spell, { activation: { type: "action", value: 1, condition: "" } }])));
    dropCastFallbacks(this, InscrutableStaff.CASTS.map((cast) => cast.spell));
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "20", [{ period: "dawn", type: "formula", formula: "2d10" }]);
  }

}
