import DDBEnricherData from "../data/DDBEnricherData";
import SoulbinderItem from "./_SoulbinderItem";

/**
 * Bracers of the Spellbreaker, a Soulbinder's item (Flee, Mortals!): damage from the wearer's spell
 * attacks ignores resistance (a dnd5e damage rule on spell attack rolls), and the Soulbinder curse.
 * The Advantage on saves against spells and magical effects is the parser's own AC5e effect, read
 * from the description.
 */
export default class BracersOfTheSpellbreaker extends SoulbinderItem {

  override get soulbinderEffects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return DDBEnricherData.damageRuleEffect(
      "Bracers of the Spellbreaker: Spell Attacks",
      helper.ignoreResistanceChanges("ALL", { conditions: helper.SPELL_ATTACK_FILTER }),
      { description: "Damage from your spell attacks ignores the target's resistances." },
    );
  }

}
