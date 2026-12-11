import _Warlord from "./_Warlord";
import { actionActivation } from "../../data/ActivityShapes";

/**
 * Packleader's Presence level 3. Manipulate Earth and a chosen Druid cantrip stay in the spellbook;
 * one Leadership Die casts Fog Cloud or Snare (with a casting time of one action) as 1st-level
 * spells, or the chosen 1st-level Druid spell, with Wisdom as the spellcasting ability.
 * FEATURE_LEVELED_SPELLS_IGNORE drops DDB's slot-less copies of the leveled spells in favour of
 * these casts. The chosen spell is read from the character, so a munched feature has only the two
 * named casts.
 */
export default class NaturesGift extends _Warlord {

  static FIXED_SPELLS = ["Fog Cloud", "Snare"];

  override get type(): IDDBActivityType | null {
    return _Warlord.ACTIVITY_TYPES.NONE;
  }

  override get useDefaultAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const chosen = this.chosenFeatureSpells()
      .map((spell) => spell.name)
      .filter((name) => !NaturesGift.FIXED_SPELLS.includes(name.replace(/ \(Legacy\)$/, "")));
    return [...NaturesGift.FIXED_SPELLS, ...chosen].map((spell) => {
      const hint = _Warlord.castHint(spell, { ability: "wis", level: 1, dice: 1 });
      if (spell === "Snare") {
        hint.overrideActivation = true;
        hint.data = {
          ...hint.data,
          activation: actionActivation(),
        };
      }
      return {
        init: {
          name: spell,
          type: _Warlord.ACTIVITY_TYPES.CAST,
          id: _Warlord.castId(spell, 1),
        },
        build: {
          generateSpell: true,
          generateConsumption: false,
        },
        overrides: hint,
      };
    });
  }

}
