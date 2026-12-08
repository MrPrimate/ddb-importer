import DDBEnricherData from "../../data/DDBEnricherData";
import _MonsterFeatureSupport from "./_MonsterFeatureSupport";

/**
 * Spell Turning (the crag cat, fleecemane lion, gold-forged sentinel, Theran chimera and Durnan):
 * "The cat has advantage on saving throws against any spell that targets only the cat (not an
 * area)." AC5e gives save advantage against a spell whose activity places no area and whose use
 * targeted at most one token; a use with no recorded targets still counts, as the save cannot tell.
 * Turning the spell back on its caster is left to the GM. Durnan's ring condition is not tracked:
 * his stat block wears it.
 */
export default class SpellTurning extends _MonsterFeatureSupport {

  override get effects(): IDDBEffectHint[] {
    if (!(/\badvantage on (?:a )?saving throws? against any spell that targets only\b/i).test(this.text)) return [];
    return [
      {
        name: this.name,
        ac5eOnly: true,
        options: {
          transfer: true,
          description: `<p>${this.text}</p>`,
        },
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange(
            `isSpell && !isAoE && !(targets?.length > 1); name=${this.name}`,
            20,
            "flags.automated-conditions-5e.save.advantage",
          ),
        ],
      },
    ];
  }

}
