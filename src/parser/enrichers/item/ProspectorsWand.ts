import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { activityRoll } from "../data/ActivityShapes";

/**
 * Prospector's Wand (Exploring Eberron): DDB's 5 charges (1d4 + 1 back at dawn) and its casts stand:
 * locate creature (2 charges), locate object (1) and locate animals or plants (1, which can also seek
 * a named mineral in a set quantity, described). Spending the last charge rolls a d20, destroying the
 * wand on a 1. DDB's parse also made a primary utility with a stray 30-foot sphere.
 */
export default class ProspectorsWand extends DDBEnricherData {

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Last Charge", {
        condition: "You expend the wand's last charge: on a 1, the wand crumbles into ashes and is destroyed",
        roll: activityRoll({ formula: "1d20", name: "Last Charge" }),
      }),
    ];
  }

}
