import { DICTIONARY } from "../../../config/_module";
import DDBEnricherData from "../data/DDBEnricherData";
import { activityTarget } from "../data/ActivityShapes";

/**
 * The target has Advantage on every ability check, attack roll and saving throw: per-ability check
 * and save keys (dnd5e drops a mode on the global `rolls.ability` keys for actors without stored
 * data) and the attack mode. Attack rolls against it have Advantage through midi/AC5e, and saves
 * against its spells and effects through AC5e. The Charisma save
 * is only for an unwilling target. One more target per slot level above 6th, as printed.
 */
export default class HeroOfFable extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        target: activityTarget({
          type: "creature",
          count: "1 + max(@item.level - 6, 0)",
          special: "Saves only if unwilling",
          prompt: true,
        }),
      },
    };
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Hero of Fable",
        activityMatch: "Cast",
        options: {
          description: "Advantage on all ability checks, attack rolls and saving throws. Creatures that attack you, or make a saving throw against a spell or effect originating from you, have Advantage on the roll.",
        },
        changes: [
          ...DICTIONARY.actor.abilities.map((ability) => DDBEnricherData.ChangeHelper.advantageAbilityCheckChange(ability.value)),
          ...DICTIONARY.actor.abilities.map((ability) => DDBEnricherData.ChangeHelper.advantageAbilitySaveChange(ability.value)),
          DDBEnricherData.ChangeHelper.advantageAttackChange(),
          DDBEnricherData.ChangeHelper.advantageDeathSaveChange(),
        ],
        midiChanges: [
          DDBEnricherData.ChangeHelper.unsignedAddChange("1", 20, "flags.midi-qol.grants.advantage.attack.all"),
        ],
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange("1", 20, "flags.automated-conditions-5e.grants.attack.advantage"),
          DDBEnricherData.ChangeHelper.ac5eChange("1", 20, "flags.automated-conditions-5e.grants.save.advantage"),
        ],
      },
    ];
  }

}
