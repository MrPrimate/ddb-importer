import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { feetRange, specialDuration } from "../data/ActivityShapes";

/**
 * Staff of Climbing Ivy (Humblewood Tales): beside DDB's quarterstaff attack, its three command words.
 * Growth (Bonus Action) sends up to 120 feet of vines at 30 feet a round toward a surface or unattended
 * object; Grasp (no action) anchors them; Grapple (action) retracts them at 30 feet a round, pulling you
 * to the surface or the object to you. The vines (AC 14, 45 Hit Points, Strength 16, 240 pounds) are by
 * hand.
 */
export default class StaffOfClimbingIvy extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const holding = "While holding the staff, speak its";
    return [
      itemFeature("Growth", {
        activationType: "bonus",
        condition: `${holding} first command word: up to 120 feet of creeping vines grow toward a solid surface or unattended object you can see, at 30 feet per round`,
        range: feetRange("120"),
        duration: specialDuration("Until the vines retract"),
      }),
      itemFeature("Grasp", {
        activationType: "special",
        condition: `${holding} second command word (no action): the vines affix themselves to a surface or unattended object within their reach, one at a time`,
      }),
      itemFeature("Grapple", {
        activationType: "action",
        condition: `${holding} third command word: the vines retract at 30 feet per round, pulling you toward the surface they are anchored to, or the anchored object toward you`,
      }),
    ];
  }

}
