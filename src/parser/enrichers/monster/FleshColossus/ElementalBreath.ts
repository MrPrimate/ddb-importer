import ChosenDamageType from "../Generic/ChosenDamageType";
import { specialActivation } from "../../data/ActivityShapes";

/**
 * The breath's damage type is the colossus's pick. The force damage to creatures inside its chest
 * cavity has no save, so it is its own special activity rather than a second part of the breath.
 */
export default class ElementalBreath extends ChosenDamageType {

  get chestSentence(): string {
    return this.sentences(this.text).find((sentence) => (/\binside the [\w ]+?'s chest cavity take\b/i).test(sentence)) ?? "";
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const damageParts = this.damageTokens(this.chestSentence).map((token) => token.part);
    if (damageParts.length === 0) return [];
    return [
      this.extra("Chest Cavity Damage", "ddbChestCavity01", "damage", {
        generateDamage: true,
        damageParts,
        activationOverride: specialActivation("Creatures inside the chest cavity, when the colossus exhales"),
      }),
    ];
  }

}
