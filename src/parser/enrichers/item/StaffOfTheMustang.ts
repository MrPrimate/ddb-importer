import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, offMidiHitPath } from "./_ItemActivities";
import { activityRoll } from "../data/ActivityShapes";

/**
 * Staff of the Mustang (The Griffon's Saddlebag: Book One): 10 charges, 1d6 + 4 back at dawn (DDB's). A
 * charge casts phantom steed (DDB's cast), or with a command word takes the Dash action as a Bonus Action
 * (Gallop). Expending the last charge calls for a d20, a 1 breaking the staff (Last Charge).
 */
export default class StaffOfTheMustang extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      offMidiHitPath(itemFeature("Gallop", {
        activationType: "bonus",
        charges: "1",
        condition: "Speak the command word while holding the staff: take the Dash action",
      })),
      offMidiHitPath(itemFeature("Last Charge", {
        condition: "You expend the staff's last charge: on a 1, it breaks in two as if bitten and is destroyed",
        roll: activityRoll({ formula: "1d20", name: "Last Charge" }),
      })),
    ];
  }

}
