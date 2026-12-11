import DDBEnricherData from "../data/DDBEnricherData";
import { targetPatch } from "../data/ActivityShapes";

/**
 * DDB sent a bare utility with no target type. There is no save: the caster picks one of two
 * illusions for a creature they can see, each its own effect on the cast.
 */
export default class CurseOfThePutridHusk extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        target: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          special: "A creature you can see",
          override: true,
        }),
        // the illusions are alternatives: midi asks which to apply instead of applying both
        midiProperties: { chooseEffects: true },
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Curse of the Putrid Husk: Selfless",
        activityMatch: "Cast",
        options: {
          description: "You believe your body is rotting and try to keep the disease from your allies. Whenever you start your turn within 30 feet of an ally, you take the Dash action and move away from your nearest ally by the safest route, unless there is nowhere to move.",
        },
      },
      {
        name: "Curse of the Putrid Husk: Spiteful",
        activityMatch: "Cast",
        options: {
          description: "You believe your body is rotting and try to spread the disease to your enemies. On each of your turns you take the Dash action and move toward your nearest enemy by the safest route, unless there is nowhere to move. When an enemy is within 5 feet of you, you make an Unarmed Strike against it.",
        },
      },
    ];
  }

}
