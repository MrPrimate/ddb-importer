import DDBEnricherData from "../data/DDBEnricherData";
import { itemCast, itemFeature, setItemCastCharges, shippedItemSpellNames } from "./_ItemActivities";

/**
 * Crook of Rao (Tasha's Cauldron of Everything): 6 charges regaining 1d6 at dawn cast five spells
 * (save DC 18) for 1 to 3 charges. Absolute Banishment (10 minutes, no charge) banishes every fiend
 * below challenge rating 19 within 1 mile for 100 years; it, and spending the last charge, call for
 * a d100 on the Extraplanar Reversal table (Failing Matrix). The parser read the banishment as a
 * charge-spending action with a 60 foot area.
 */
export default class CrookOfRao extends DDBEnricherData {

  static SPELLS: [string, number][] = [
    ["Aura of Life", 2],
    ["Aura of Purity", 2],
    ["Banishment", 1],
    ["Beacon of Hope", 1],
    ["Mass Cure Wounds", 3],
  ];

  override get activity(): IDDBActivityData {
    return {
      name: "Absolute Banishment",
      activationType: "minute",
      activationValue: 10,
      activationCondition: "While attuned and holding the crook: every fiend below challenge rating 19 within range returns to its home plane and can't return for 100 years; then roll on the Extraplanar Reversal table",
      noConsumeTargets: true,
      targetType: "creature",
      noTemplate: true,
      data: {
        range: { value: "1", units: "mi", special: "", override: true },
        duration: { value: "", units: "inst", special: "", override: true },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const shipped = shippedItemSpellNames(this);
    return [
      itemFeature("Extraplanar Reversal", {
        condition: "After Absolute Banishment, or when the last charge is spent",
        roll: { formula: "1d100", name: "Extraplanar Reversal" },
      }),
      ...CrookOfRao.SPELLS
        .filter(([spell]) => !shipped.includes(spell))
        .map(([spell, charges]) => itemCast(spell, { charges, dc: 18 })),
    ];
  }

  /** The shipped casts take the printed charges and DC too. */
  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data, CrookOfRao.SPELLS.map(([spell, charges]) => ({ spell, charges, dc: 18 })));
  }

}
