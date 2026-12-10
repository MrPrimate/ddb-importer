import DDBEnricherData from "../../data/DDBEnricherData";
import Maneuver from "./Maneuver";
import { activityRoll } from "../../data/ActivityShapes";

export default class ManeuverEvasiveFootwork extends Maneuver {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      targetType: "self",
      addItemConsume: true,
      // 2024: "As a Bonus Action ... take the Disengage action"; 2014: as you move
      activationType: this.is2014 ? "special" : "bonus",
      data: {
        roll: activityRoll({ formula: this.diceString, name: "AC Bonus", visible: false }),
        // one effect per rolled result: Midi prompts for the one rolled rather than applying all twelve
        midiProperties: { chooseEffects: true },
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return this.rolledAcEffects("Evasive Footwork", this.is2014 ? {} : { expiry: "sourceStart" });
  }

}
