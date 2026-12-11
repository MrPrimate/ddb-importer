import DDBEnricherData from "../../data/DDBEnricherData";
import Maneuver from "./Maneuver";
import { activityRoll, rangePatch, targetPatch } from "../../data/ActivityShapes";

/**
 * Warding Maneuver (World of Warcraft Battle Master maneuver): a Reaction when you or a creature
 * within 5 feet is hit, wielding a Melee weapon or Shield; the Superiority Die is added to the
 * target's AC against that attack, and if it still hits the target resists its damage.
 */
export default class ManeuverWardingManeuver extends Maneuver {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      addItemConsume: true,
      activationType: "reaction",
      activationCondition: "You or a creature within 5 feet of you is hit by an attack roll",
      data: {
        roll: activityRoll({ formula: this.diceString, name: "AC Bonus", visible: false }),
        range: rangePatch({ units: "ft", value: "5" }),
        target: targetPatch({ type: "creature", count: "1", override: true }),
        // one effect per rolled result: Midi prompts for the one rolled rather than applying all twelve
        midiProperties: { chooseEffects: true },
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return this.rolledAcEffects("Warding Maneuver", {
      description: "Against the triggering attack only; if it still hits, you have Resistance to its damage.",
    });
  }

}
