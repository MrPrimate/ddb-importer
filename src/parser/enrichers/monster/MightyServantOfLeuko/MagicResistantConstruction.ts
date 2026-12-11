import DDBEnricherData from "../../data/DDBEnricherData";
import MagicResistance from "../Generic/MagicResistance";

/**
 * "The servant has advantage on saving throws against spells and other magical effects, and spell
 * attacks made against it have disadvantage": Magic Resistance's save advantage, plus Disadvantage
 * granted to spell attacks against it on the same AC5e and midi-qol effects. AC5e reads the attack's
 * type, as midi does, because its `isSpell` holds only for spell items and a monster's spell attack
 * is a weapon.
 */
export default class MagicResistantConstruction extends MagicResistance {

  get spellAttackDisadvantage(): boolean {
    return (/\bspell attacks (?:made )?against (?:it|him|her) have disadvantage\b/i).test(this.ddbParser?.strippedHtml ?? "");
  }

  override get effects(): IDDBEffectHint[] {
    const effects = super.effects;
    if (!this.spellAttackDisadvantage) return effects;
    const C = DDBEnricherData.ChangeHelper;
    return effects.map((effect) => ({
      ...effect,
      ...(effect.ac5eChanges
        ? { ac5eChanges: [...effect.ac5eChanges, C.ac5eChange("actionType.msak || actionType.rsak", 20, "flags.automated-conditions-5e.grants.attack.disadvantage")] }
        : {}),
      ...(effect.midiChanges
        ? {
          midiChanges: [
            ...effect.midiChanges,
            C.unsignedAddChange("1", 20, "flags.midi-qol.grants.disadvantage.attack.msak"),
            C.unsignedAddChange("1", 20, "flags.midi-qol.grants.disadvantage.attack.rsak"),
          ],
        }
        : {}),
    }));
  }

}
