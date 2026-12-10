import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Ring of Hidden Desire (Grim Hollow: Player Pack): three times a day, recharging at midnight (the
 * parse found the uses but no recovery), an action and a DC 13 Wisdom save teach you a creature's
 * darkest desire; a creature that saves is immune for 24 hours, one with Intelligence 3 or lower is
 * unaffected. The parse read the 24-hour immunity as the duration.
 */
export default class RingOfHiddenDesire extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Learn a Darkest Desire",
      // a character import has no parsed pool, so the parse adds no use to spend
      addItemConsume: true,
      activationCondition: "A creature you can see with an Intelligence above 3, not immune from saving in the last 24 hours: on a failure you learn its darkest desire, on a success it is immune for 24 hours",
      overrideActivation: true,
      data: {
        duration: instantDuration(),
      },
    };
  }

  override get override(): IDDBOverrideData {
    // DDB sends the item no limited use, so on a character import these are its only uses
    return itemUses(this, "3", [{ period: "day", type: "recoverAll", formula: "" }]);
  }

}
