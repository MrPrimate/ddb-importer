import WeaponProperties from "./_WeaponProperties";
import { itemCastSpellName, optinSkillAdvantage } from "./_ItemActivities";
import { itemUsesTarget } from "../data/ActivityShapes";

/**
 * Harp of Valor (The Griffon's Saddlebag: Book One): a +2 shortbow (DDB's) that is also a harp and a
 * Spellcasting Focus; its arrows deal Thunder damage (DDB's damage type). Advantage on Charisma
 * (Performance) checks made with the harp (an AC5e opt-in, or a toggle). 10 charges, 1d6 + 4 back at
 * dawn (DDB's): magic missile or thunderwave at a level equal to the charges spent, up to 5, with your
 * own spell save DC (DDB's casts, scaling a charge per level).
 */
export default class HarpOfValor extends WeaponProperties {

  static SPELLS = ["Magic Missile", "Thunderwave"];

  override get effects(): IDDBEffectHint[] {
    if (this.stopDefaultActivity) return [];
    return optinSkillAdvantage(
      "Harp of Valor: Performance",
      "prf",
      "Performance check made with the harp",
      "Advantage on Charisma (Performance) checks made with the harp.",
    );
  }

  override async cleanup(): Promise<void> {
    for (const activity of Object.values((this.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {})) {
      if (activity.type !== "cast" || !HarpOfValor.SPELLS.includes(itemCastSpellName(activity))) continue;
      // one charge per spell level: each step of scaling spends one more and raises the level
      foundry.utils.setProperty(activity, "consumption", {
        ...activity.consumption,
        targets: [itemUsesTarget("1", "", { scalingMode: "amount", scalingFormula: "1" })],
        scaling: { allowed: true, max: "5" },
      });
    }
  }

}
