import DDBEnricherData from "../data/DDBEnricherData";
import { itemProperty } from "./_ItemActivities";

/**
 * Necrotic Bomb (Abomination Vaults), the Basic, Moderate, Greater and Major records: thrown in place
 * of one attack of the Attack action at a creature you can see within 20 feet, which makes a
 * Dexterity save (DC 8 plus your Dexterity modifier and Proficiency Bonus, as a formula, since the
 * Dexterity calculation would also add spell save DC bonuses) or takes the bomb's necrotic damage. On
 * a success the target takes the bomb's lesser damage, as does each creature within 5 feet of it
 * (the Miasma). Constructs take no damage (by hand). DDB's parse was a utility. The family record
 * names every size and is left alone.
 */
export default class NecroticBomb extends DDBEnricherData {

  static TIERS: Record<string, { fail: number; splash: { number?: number; denomination?: number; bonus?: string } }> = {
    Basic: { fail: 2, splash: { bonus: "1" } },
    Moderate: { fail: 4, splash: { number: 1, denomination: 4 } },
    Greater: { fail: 6, splash: { number: 1, denomination: 6 } },
    Major: { fail: 8, splash: { number: 1, denomination: 8 } },
  };

  get tier(): typeof NecroticBomb.TIERS[string] | null {
    const name = this.ddbParser?.originalName ?? this.data.name;
    const key = Object.keys(NecroticBomb.TIERS).find((tier) => name.includes(tier));
    return key ? NecroticBomb.TIERS[key] : null;
  }

  override get type(): IDDBActivityType | null {
    return this.tier ? DDBEnricherData.ACTIVITY_TYPES.SAVE : null;
  }

  override get activity(): IDDBActivityData | null {
    const tier = this.tier;
    if (!tier) return null;
    return {
      name: "Throw",
      activationType: "action",
      activationCondition: "In place of one attack of the Attack action",
      overrideActivation: true,
      addItemConsume: true,
      noTemplate: true,
      data: {
        range: { value: "20", units: "ft", special: "", override: true },
        target: {
          override: true,
          prompt: true,
          affects: { count: "1", type: "creature", choice: false, special: "A creature you can see" },
          template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" },
        } as I5eActivity["target"],
        duration: { value: "", units: "inst", special: "", override: true },
        save: { ability: ["dex"], dc: { calculation: "", formula: "8 + @abilities.dex.mod + @prof" } },
        damage: {
          onSave: "none",
          parts: [DDBEnricherData.basicDamagePart({ number: tier.fail, denomination: 6, types: ["necrotic"] })],
        },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const tier = this.tier;
    if (!tier) return [];
    return [
      itemProperty("Miasma", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        condition: "After the throw: the target on a successful save, and each creature within 5 feet of the target either way",
        damageParts: [DDBEnricherData.basicDamagePart({ ...tier.splash, types: ["necrotic"] })],
        template: { type: "radius", size: "5", units: "ft" } as I5eActivityTarget["template"],
        range: { value: "20", units: "ft" },
        noeffect: true,
        data: { duration: { value: "", units: "inst", special: "", override: true } },
      }),
    ];
  }

  override get override(): IDDBOverrideData | null {
    return this.tier ? { spendOwnQuantity: true, trackingEffect: false } : null;
  }

}
