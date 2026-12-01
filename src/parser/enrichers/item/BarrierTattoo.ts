import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Barrier Tattoo (Tasha's Cauldron of Everything), one record per rarity plus the root: while you
 * wear no armor (a shield is allowed), AC 12 + Dexterity (uncommon), 15 + Dexterity up to +2 (rare)
 * or 18 (very rare). DDB's modifier formula applied in armor too, where the higher value won; here
 * the formula is unarmored only. The root, whose rarity varies, gets none.
 */
export default class BarrierTattoo extends DDBEnricherData {

  static FORMULAS: [RegExp, string][] = [
    [/\(Very Rare\)/i, "18"],
    [/\(Rare\)/i, "15 + min(2, @abilities.dex.mod)"],
    [/\(Uncommon\)/i, "12 + @abilities.dex.mod"],
  ];

  get formula(): string | null {
    const match = BarrierTattoo.FORMULAS.find(([pattern]) => pattern.test(this.ddbParser.originalName));
    return match ? match[1] : null;
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    const formula = this.formula;
    if (!formula) return [];
    return [
      {
        name: "Barrier Tattoo: Protection",
        options: { transfer: true },
        changes: [
          DDBEnricherData.ChangeHelper.acUnarmoredFormulaAddChange(formula),
        ],
      },
    ];
  }

}
