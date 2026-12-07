import DDBEnricherData from "../data/DDBEnricherData";
import { castFallbacks, dropCastFallbacks, itemCast, itemCastId, itemUses, setItemCastCharges } from "./_ItemActivities";
import { lastChargeCheck } from "./_LastChargeCheck";

/**
 * Wand of Necrosis (The Griffon's Saddlebag: Book Two): 7 charges, 1d6 + 1 back at dawn. While held
 * with a charge left, resistance to necrotic damage: a transferring effect suppressed once every
 * charge is spent. DDB's casts (save DC 15, +7 to hit) cost blight 4, finger of death 7 and ray of
 * enfeeblement 2. Inflict wounds costs 1 charge per spell level, which DDB's flat 1-charge cast does
 * not scale, so it is built here (DDB's then gives way as a duplicate), with a second cast for the
 * 30-foot range at one more charge. The d20 after the last charge: on a 1 the wand explodes as a
 * finger of death on you alone.
 */
export default class WandOfNecrosis extends DDBEnricherData {

  static CHARGES = 7;

  static CASTS = [
    { spell: "Blight", charges: 4 },
    { spell: "Finger of Death", charges: 7 },
    { spell: "Ray of Enfeeblement", charges: 2 },
  ];

  static WOUNDS = "Inflict Wounds";

  static RANGED_WOUNDS = "Inflict Wounds (30 Feet)";

  /** An inflict wounds cast spending `charges` at 1st level and 1 more per spell level above it. */
  static woundsCast(name: string, charges: number, condition: string, range?: I5eActivity["range"]): IDDBAdditionalActivity {
    const cast = itemCast(WandOfNecrosis.WOUNDS, { charges, dc: 15, attack: 7 });
    cast.init = { ...cast.init!, name, id: itemCastId(name) };
    cast.overrides = {
      ...cast.overrides,
      addScalingMode: "amount",
      addScalingFormula: "1",
      // the highest spell level the remaining charges pay for
      addConsumptionScalingMax: charges > 1 ? `@item.uses.value - ${charges - 1}` : "@item.uses.value",
      data: {
        ...cast.overrides?.data,
        ...(range ? { range } : {}),
        activation: { type: "action", value: 1, condition, override: true },
      },
    };
    return cast;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const ranged = WandOfNecrosis.woundsCast(
      WandOfNecrosis.RANGED_WOUNDS,
      2,
      "While holding the wand: 1 extra charge gives the spell a 30-foot range",
      { value: "30", units: "ft", special: "", override: true },
    );
    // a second copy of the spell in the spellbook would read as a duplicate
    ranged.build = { ...ranged.build, spellOverride: { ...ranged.build?.spellOverride, spellbook: false } };
    const [woundsFallback] = castFallbacks([{
      spell: WandOfNecrosis.WOUNDS,
      charges: 1,
      dc: 15,
      condition: "While holding the wand (+7 to hit if the spell makes an attack): 1 charge per spell level, plus 1 more for a 30-foot range",
    }]);
    woundsFallback.overrides = {
      ...woundsFallback.overrides,
      addScalingMode: "amount",
      addScalingFormula: "1",
      addConsumptionScalingMax: "@item.uses.value",
    };
    return [
      WandOfNecrosis.woundsCast(WandOfNecrosis.WOUNDS, 1, "While holding the wand"),
      ranged,
      ...castFallbacks(WandOfNecrosis.CASTS.map((cast) => ({ ...cast, dc: 15, condition: "While holding the wand" }))),
      woundsFallback,
      lastChargeCheck("After spending the last charge; on a 1, the wand explodes and is destroyed, duplicating finger of death on you alone: if it makes you a zombie, you obey the nearest lich within 100 miles"),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Wand of Necrosis: Necrotic Resistance",
        changes: [helper.damageResistanceChange("necrotic")],
        data: {
          system: {
            // dnd5e has no live charge count when item effects apply, so the spent count stands in
            conditions: helper.conditions({ k: "item.uses.spent", o: "lt", v: WandOfNecrosis.CHARGES }),
          },
        },
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: "While you hold the wand and it has at least 1 charge, you have resistance to necrotic damage.",
        },
      },
    ];
  }

  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data, WandOfNecrosis.CASTS);
    dropCastFallbacks(this, [...WandOfNecrosis.CASTS.map((cast) => cast.spell), WandOfNecrosis.WOUNDS]);
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, `${WandOfNecrosis.CHARGES}`, [{ period: "dawn", type: "formula", formula: "1d6 + 1" }]);
  }

}
