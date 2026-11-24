import DDBEnricherData from "../data/DDBEnricherData";

/**
 * The caster's ward against magic. dnd5e cannot tell what a saving throw is against, so the
 * Advantage is AC5e's spell or magical effect filter and midi's magic resistance, and the
 * half-to-no-damage clause is midi's semi super saver: no damage on a success and failures
 * unchanged (super saver would also halve a failure). Midi applies it to every save, not only
 * magical ones.
 */
export default class ElminstersElusion extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      targetSelf: true,
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Elminster's Elusion",
        activityMatch: "Cast",
        options: {
          durationSeconds: 600,
          description: "Advantage on saving throws against spells and magical effects; a successful save against one that deals half damage on a success deals no damage instead.",
        },
        midiChanges: [
          DDBEnricherData.ChangeHelper.customChange("1", 20, "flags.midi-qol.magicResistance.all"),
          DDBEnricherData.ChangeHelper.customChange("1", 20, "flags.midi-qol.semiSuperSaver.all"),
        ],
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange("isSpell || isMagical", 20, "flags.automated-conditions-5e.save.advantage"),
        ],
      },
    ];
  }

}
