import DDBEnricherData from "../data/DDBEnricherData";
import { castFallbacks, dropCastFallbacks, itemCast, itemFeature, itemUses, setItemCastCharges, shippedItemSpellNames } from "./_ItemActivities";

interface IFeatherSpell {
  spell: string;
  /** the 2014 spell's casting time, for its "Cast <Spell>" fallback */
  activationType?: TActivationCost;
  /** the spell calls for a saving throw, so its fallback names the helm's DC */
  save?: boolean;
}

interface IFeatherCast extends IFeatherSpell {
  charges: number;
  dc: number;
}

/**
 * Feathered Helm and its feather records (Humblewood Campaign Setting): 3 charges regaining 1d3 at
 * dawn (DDB's) spent on the gifting birdfolk's spells, with save DC 16 for any spell the helm casts.
 * The Luma feather casts a random 1st-level sorcerer spell, then a d20: a 20 refunds the charge, a 1
 * also targets you. DDB's unsuffixed record carries every feather, so it gets every feather's
 * spells.
 */
export default class FeatheredHelm extends DDBEnricherData {

  static FEATHERS: Record<string, IFeatherSpell[]> = {
    Corvum: [{ spell: "Tasha's Hideous Laughter", save: true }, { spell: "Detect Thoughts", save: true }],
    Gallus: [{ spell: "Bless" }, { spell: "Aid" }],
    Raptor: [{ spell: "Hunter's Mark", activationType: "bonus" }, { spell: "Magic Weapon", activationType: "bonus" }],
    Strig: [{ spell: "Divine Favor", activationType: "bonus" }, { spell: "Pass without Trace" }],
  };

  static LUMA = "Random Sorcerer Spell";

  static LUMA_REFUND = "Rolled a 20: Regain the Charge";

  /** The feather this record is for, or null for DDB's record carrying them all. */
  get feather(): string | null {
    // DDB's own name: a renamed character item keeps its feather
    const name = String(foundry.utils.getProperty(this.ddbParser, "ddbName") ?? this.ddbParser?.originalName ?? this.name);
    return ["Corvum", "Gallus", "Luma", "Raptor", "Strig"].find((feather) => name.startsWith(`${feather} `)) ?? null;
  }

  /** The first spell of a feather costs one charge and the second two. */
  get casts(): IFeatherCast[] {
    const feathers = this.feather
      ? [FeatheredHelm.FEATHERS[this.feather] ?? []]
      : Object.values(FeatheredHelm.FEATHERS);
    return feathers.flatMap((spells) => spells.map((spell, index) => ({ ...spell, charges: index + 1, dc: 16 })));
  }

  get hasLuma(): boolean {
    return this.feather === null || this.feather === "Luma";
  }

  override get activity(): IDDBActivityData {
    // the other helms keep DDB's parsed charge use, hidden until attuned like the casts
    if (this.feather !== "Luma") return { data: { visibility: { requireMagic: true } } };
    return FeatheredHelm.lumaActivity();
  }

  /** The Luma feather's random spell, on one charge, with its d20. */
  static lumaActivity(): IDDBActivityData {
    return {
      name: FeatheredHelm.LUMA,
      activationType: "action",
      activationCondition: "Cast a random 1st-level sorcerer spell (save DC 16), then roll a d20: on a 1 the spell also targets you, or fizzles if you were its only target",
      overrideActivation: true,
      // a charge whatever the parsed activity spent: a payload without limitedUse parses no spend
      noConsumeTargets: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      data: {
        roll: { prompt: false, visible: true, formula: "1d20", name: "Luma Feather" },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const shipped = shippedItemSpellNames(this);
    const luma = this.hasLuma
      ? [
        ...(this.feather === null
          ? [itemFeature(FeatheredHelm.LUMA, {
            activationType: "action",
            condition: "Luma feather: cast a random 1st-level sorcerer spell (save DC 16), then roll a d20: on a 1 the spell also targets you, or fizzles if you were its only target",
            charges: "1",
            roll: { formula: "1d20", name: "Luma Feather" },
          })]
          : []),
        itemFeature(FeatheredHelm.LUMA_REFUND, {
          condition: "Luma feather: on a 20 you can use the helm again without expending a charge",
          charges: "-min(1, @item.uses.spent)",
        }),
      ]
      : [];
    return [
      ...castFallbacks(this.casts.map(({ save, dc, ...cast }) => ({ ...cast, ...(save ? { dc } : {}), condition: "While wearing the helm" }))),
      ...this.casts.filter((cast) => !shipped.includes(cast.spell))
        .map((cast) => itemCast(cast.spell, { charges: cast.charges, dc: cast.dc })),
      ...luma,
    ];
  }

  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data, this.casts);
    dropCastFallbacks(this, this.casts.map((cast) => cast.spell));
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "3", [{ period: "dawn", type: "formula", formula: "1d3" }]);
  }

}
