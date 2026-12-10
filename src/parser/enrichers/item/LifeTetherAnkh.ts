import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Life Tether Ankh (The Griffon's Saddlebag: Book Two): while wearing it, you can turn a failed death
 * saving throw into a success (no action), after which it shatters (a single use that destroys the
 * item). Used against a roll that would give two failures, it gives one success and one failure; the
 * three-and-three tiebreak roll is text.
 */
export default class LifeTetherAnkh extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Hold On to Life",
      activationType: "special",
      activationCondition: "You fail a death saving throw while wearing the ankh: succeed instead. If the roll would have given two failures, take one success and one failure. With 3 successes and 3 failures, roll a final death save: stabilize on a success, die on a failure",
      overrideActivation: true,
      addItemConsume: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: instantDuration(),
      },
    };
  }

  override get override(): IDDBOverrideData {
    const uses = itemUses(this, "1");
    return { ...uses, uses: { ...uses.uses, autoDestroy: true } };
  }

}
