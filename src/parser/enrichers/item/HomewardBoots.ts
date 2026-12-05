import DDBEnricherData from "../data/DDBEnricherData";
import { setItemCastDetails, setItemCastManualUse } from "./_ItemActivities";

/**
 * Homeward Boots: the first command word draws a permanent teleportation circle under you, the
 * second teleports you to it, and once the boots teleport you they can't again until 1d3 days have
 * passed. dnd5e has no such period, so the cast (the teleport) has one use restored by hand, kept
 * across a re-import; drawing the circle is the parse's unlimited utility.
 */
export default class HomewardBoots extends DDBEnricherData {

  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true };
  }

  override async cleanup(): Promise<void> {
    const activities = (this.data.system?.activities ?? {}) as Record<string, I5eActivity>;
    const circle = Object.values(activities).find((activity) => activity.type === "utility" && !activity.name);
    if (circle) circle.name = "Draw Home Circle";
    setItemCastManualUse(this.data, ["Teleportation Circle"]);
    setItemCastDetails(this.data, {
      "Teleportation Circle": {
        activation: {
          type: "action",
          value: 1,
          condition: "The second command word: teleport to the circle the first command word drew; restore the use once 1d3 days have passed",
        },
      },
    });
  }

}
