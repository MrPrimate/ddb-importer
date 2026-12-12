import DDBEnricherData from "../../data/DDBEnricherData";
import ArcaneShotOption from "./ArcaneShotOption";
import { damagePatch, rangePatch, savePatch } from "../../data/ActivityShapes";

/**
 * Shared shape for the AU 2024 Arcane Shot options: the DDB action carries a fixed die for the
 * captured level, so the damage part is rewritten onto the Arcane Shot Die scale and the save
 * DC onto Intelligence.
 */
export default abstract class _ArcaneShot2024Option extends ArcaneShotOption {

  /** number of Arcane Shot Dice the option rolls */
  protected get diceCount(): number {
    return 1;
  }

  protected abstract get damageType(): string;

  protected get scaleFormula(): string {
    return this.diceCount === 1
      ? `@scale.${this.subclassIdentifier("Arcane Archer")}.arcane-shot`
      : `${this.diceCount}@scale.${this.subclassIdentifier("Arcane Archer")}.arcane-shot.die`;
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData | null {
    return {
      data: {
        damage: damagePatch({
          onSave: "full",
          critical: true,
          parts: [
            DDBEnricherData.basicDamagePart({
              customFormula: this.scaleFormula,
              types: [this.damageType],
            }),
          ],
        }),
        save: savePatch({
          calculation: "int",
          dc: "",
        }),
        range: rangePatch({ units: "spec", value: null }),
      },
    };
  }

}
