import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";
import { specialRange } from "../data/ActivityShapes";

/**
 * Ring of Hidden Desires (Grim Hollow Campaign Guide): once a day (it recharges at midnight) a Magic
 * action makes a creature you can see succeed on a DC 13 Wisdom save or reveal its greatest desire; a
 * creature that succeeds is immune to the ring, and one with Intelligence 3 or lower is unaffected.
 */
export default class RingOfHiddenDesires extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Learn Darkest Desire",
      activationType: "action",
      activationCondition: "On a failed save you learn the target's greatest desire; on a success the creature is immune to the ring. A creature with an Intelligence of 3 or lower is unaffected",
      overrideActivation: true,
      addItemConsume: true,
      targetType: "creature",
      targetCount: "1",
      overrideTarget: true,
      noTemplate: true,
      noeffect: true,
      data: { range: specialRange("A creature you can see") } as Partial<I5eActivity>,
    };
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1", [{ period: "day", type: "recoverAll" }]);
  }

}
