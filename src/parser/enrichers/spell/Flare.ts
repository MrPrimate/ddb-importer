import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { actionActivation, activityActivation, descriptionPatch, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Cast is the ranged spell attack. A Critical Hit covers the target in glittering light, granting
 * advantage on attacks against it until the end of the caster's next turn: midi applies an attack's
 * effects on any hit, so that effect sits on the slot-free Glittering Light, used after a
 * Critical Hit (midi's and AC5e's grants flags; natively a reminder). Falling Flare is the other
 * use of the cantrip, lighting a point until the end of the caster's next turn; the light grows
 * with the damage at character levels 5, 11 and 17.
 */
export default class Flare extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: { sort: 1 },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Glittering Light",
        type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        activation: activityActivation({ type: "special", value: 1, condition: "The attack is a Critical Hit" }),
        build: { generateDamage: false },
        overrides: { data: { sort: 2 } },
      }),
      slotFreeActivity({
        name: "Falling Flare",
        type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        activation: actionActivation(),
        target: targetPatch({
          type: "space",
          count: "1",
          choice: false,
          special: "A point in the air within range",
          template: templatePatch(),
          override: true,
        }),
        build: { generateDamage: false },
        overrides: {
          data: {
            sort: 3,
            description: descriptionPatch({ chatFlavor: "The flare falls slowly, shedding bright light in a 20-foot radius and dim light for a further 20 feet until the end of your next turn (both radii 10 feet more at character levels 5, 11 and 17)." }),
          },
        },
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Flare: Glittering",
        activityMatch: "Glittering Light",
        options: {
          expiry: "sourceEnd",
          description: "You are covered in glittering light: attack rolls against you have advantage until the end of the caster's next turn.",
        },
        midiChanges: [
          DDBEnricherData.ChangeHelper.customChange("1", 20, "flags.midi-qol.grants.advantage.attack.all"),
        ],
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange("1", 20, "flags.automated-conditions-5e.grants.attack.advantage"),
        ],
      },
    ];
  }

}
