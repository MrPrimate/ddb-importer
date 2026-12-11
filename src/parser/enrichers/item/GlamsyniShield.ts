import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";
import { feetRange, instantDuration, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Glamsyni Shield (Northlands Sagas): while wielding it, a Reaction teleports you up to 10 feet to an
 * unoccupied space you can see, once per dawn. The parsed teleport lasted a round and had no range.
 */
export default class GlamsyniShield extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Glamsyni Rune",
      activationType: "reaction",
      activationCondition: "While wielding the shield: teleport up to 10 feet to an unoccupied space you can see",
      overrideActivation: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      rangeSelf: true,
      targetType: "self",
      data: {
        range: feetRange("10"),
        duration: instantDuration(),
        target: targetPatch({
          type: "self",
          count: "",
          choice: false,
          special: "",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", units: "ft" }),
          override: true,
        }),
      },
    };
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1", [{ period: "dawn", type: "recoverAll" }]);
  }

}
