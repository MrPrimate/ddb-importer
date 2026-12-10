import { itemUses } from "./_ItemActivities";
import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Iron Ring (Flee, Mortals!): an action and the passphrase teleport you into the Cyst, or within it
 * to a place you have visited; two uses regained at dusk, which DDB's record leaves out. The curse
 * (it can't be removed) stays in the description.
 */
export default class IronRing extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Speak the Passphrase",
      activationType: "action",
      activationCondition: "Teleport to a destination in the Cyst, or, within the Cyst, to one you have visited",
      overrideActivation: true,
      targetSelf: true,
      rangeSelf: true,
      noTemplate: true,
      noConsumeTargets: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      data: {
        duration: instantDuration(),
      },
    };
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "2", [{ period: "dusk", type: "recoverAll" }]);
  }

}
