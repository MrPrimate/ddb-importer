import DDBEnricherData from "../../data/DDBEnricherData";
import { selfRange } from "../../data/ActivityShapes";

/**
 * The naina's Breath Weapons: the poison and paralyzing cones and the sleep gas "around it" all
 * start from the naina, but the parser gives every option the 20 feet of the sleep gas as a range,
 * so each breath is set to a self range.
 */
export default class BreathWeapons extends DDBEnricherData {

  override async cleanup(): Promise<void> {
    for (const activity of Object.values(this.document.system.activities as Record<string, IActivityData>)) {
      if (activity.type === "save") activity.range = selfRange();
    }
  }

}
