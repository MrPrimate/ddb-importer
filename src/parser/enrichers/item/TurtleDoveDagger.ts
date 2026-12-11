import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemUses } from "./_ItemActivities";
import { activityDuration, feetRange } from "../data/ActivityShapes";

/**
 * Turtle Dove Dagger (One-Shot Wonders: Holiday Adventure Pack): while wielding a pair, twice per Long
 * Rest you create an illusory copy of yourself as an action, lasting 1 minute or until you take
 * damage, in an unoccupied space within 30 feet; you can attack or cast as if in its space, and move
 * it 30 feet as a Bonus Action (staying within 120 feet). Advantage on attacks against a creature
 * that can see the illusion when both of you are within 5 feet of it: described.
 */
export default class TurtleDoveDagger extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Illusory Copy", {
        activationType: "action",
        condition: "While wielding a pair of Turtle Dove Daggers: the illusion lasts 1 minute or until you take damage. You can take an Attack or Magic action as if you were in its space, using your own senses; you have Advantage on attack rolls against a creature that can see the illusion while both of you are within 5 feet of it",
        charges: "1",
        range: feetRange("30"),
        duration: activityDuration({ units: "minute", value: "1" }),
      }),
      itemFeature("Move the Illusion", {
        activationType: "bonus",
        condition: "Move the illusion up to 30 feet to a space you can see; it must remain within 120 feet of you",
        range: feetRange("120"),
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "2", [{ period: "lr", type: "recoverAll" }]);
  }

}
