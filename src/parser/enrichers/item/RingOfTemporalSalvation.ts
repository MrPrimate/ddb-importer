import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Ring of Temporal Salvation (Explorer's Guide to Wildemount): when you die wearing it, you reappear
 * within 5 feet with 3d6 + your Constitution modifier hit points (your maximum rises to match if it
 * is lower) and one less level of exhaustion; then the ring turns to dust. A heal from 0, kept as a
 * spent use rather than deleting the ring.
 */
export default class RingOfTemporalSalvation extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Temporal Salvation",
      type: "heal",
      activationType: "special",
      activationCondition: "When you die while wearing the ring: reappear in an unoccupied space within 5 feet, raise your hit point maximum to match if it is lower, and reduce exhaustion by 1",
      noTemplate: true,
      targetSelf: true,
      rangeSelf: true,
      addItemConsume: true,
      data: {
        duration: instantDuration(),
        healing: DDBEnricherData.basicDamagePart({ number: 3, denomination: 6, bonus: "@abilities.con.mod", type: "healing" }),
      },
    };
  }

  // itemUses keeps the spent count on a character's record across re-imports
  override get override(): IDDBOverrideData {
    return itemUses(this, "1", []);
  }

}
