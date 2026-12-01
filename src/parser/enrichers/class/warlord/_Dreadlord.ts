import _Warlord from "./_Warlord";

/**
 * Shared helpers for the Dreadlord's Presence Demoralization Dice: a pool gained one die per
 * Leadership Die spent and spent on reactions. Its dice are the Leadership Die size; Expanded
 * Dominion (Dreadlord 15) doubles the reaction ranges.
 */
export default class _Dreadlord extends _Warlord {

  /** Identifier of the Demoralization Dice feature that holds the pool. */
  static DEMORALIZATION_POOL = "demoralization-dice";

  /** A consumption target spending Demoralization Dice. */
  static demoralizationTarget({ value = 1, scaling = false }: { value?: number | string; scaling?: boolean } = {}): I5eConsumptionTarget {
    return {
      type: "itemUses",
      target: _Dreadlord.DEMORALIZATION_POOL,
      value: `${value}`,
      scaling: { mode: scaling ? "amount" : "", formula: "" },
    };
  }

  /** Consumption spending Demoralization Dice, optionally as many as the Leadership Die limit. */
  static spendDemoralization({ value = 1, scaling = false }: { value?: number | string; scaling?: boolean } = {}): Partial<IDDBActivityData> {
    return {
      noConsumeTargets: true,
      additionalConsumptionTargets: [_Dreadlord.demoralizationTarget({ value, scaling })],
      ...(scaling ? { addConsumptionScalingMax: _Warlord.LIMIT } : {}),
    };
  }

  /** A Demoralization Dice range, doubled by Expanded Dominion. */
  dominionRange(base: number): number {
    return this.hasWarlordFeature("Expanded Dominion") ? base * 2 : base;
  }

}
