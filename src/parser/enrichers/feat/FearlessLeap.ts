import DDBEnricherData from "../data/DDBEnricherData";
import { rangePatch } from "../data/ActivityShapes";

/**
 * Shifting Combatant's Fearless Leap (DDB's action): landing a running Long Jump within 5 feet of two
 * or more enemies gives attack rolls against you Disadvantage until the start of your next turn,
 * applied to yourself with midi-qol or AC5e.
 */
export default class FearlessLeap extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      activationType: "special",
      activationCondition: "You land a Long Jump, after moving at least 10 feet, within 5 feet of two or more enemies",
      targetType: "self",
      data: {
        range: rangePatch({ units: "self", value: null, override: true }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Fearless Leap",
        // the action merges into Shifting Combatant, whose Domino Strike would otherwise link it too
        activityMatch: "Fearless Leap",
        options: {
          expiry: "sourceStart",
          description: "Attack rolls made against you have Disadvantage until the start of your next turn.",
        },
        midiChanges: [
          DDBEnricherData.ChangeHelper.unsignedAddChange("1", 20, "flags.midi-qol.grants.disadvantage.attack.all"),
        ],
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange("1", 20, "flags.automated-conditions-5e.grants.attack.disadvantage"),
        ],
      },
    ];
  }

}
