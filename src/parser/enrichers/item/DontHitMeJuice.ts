import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Don't Hit Me Juice (Obojima: Tales from the Tall Grass): thrown at a creature you can see within 30
 * feet, it makes a DC 16 Wisdom save or is pacified for 1 minute: it can't attack, cast a spell that
 * affects an enemy or deal damage to another creature, and repeats the save at the end of each of its
 * turns (the parse read a touched creature and applied nothing).
 */
export default class DontHitMeJuice extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Throw",
      activationType: "action",
      overrideActivation: true,
      targetType: "creature",
      targetCount: "1",
      overrideTarget: true,
      noTemplate: true,
      data: {
        range: { value: "30", units: "ft", special: "", override: true },
        save: { ability: ["wis"], dc: { calculation: "", formula: "16" } },
        duration: activityDuration({ units: "minute", value: "1" }),
      } as Partial<I5eActivity>,
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Pacified",
        options: {
          transfer: false,
          durationSeconds: 60,
          description: "Pacified: you can't attack, cast a spell that affects an enemy, or deal damage to another creature. Repeat the DC 16 Wisdom saving throw at the end of each of your turns, ending the effect on a success.",
        },
      },
    ];
  }

}
