import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";
import { instantDuration, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Soul Figurine (Valda's Spire of Secrets: Player Pack 2): dropping to 0 Hit Points while attuned
 * rolls 2d10 + 10 and sets your Hit Points to the result (healing from 0), once; the figurine then
 * becomes nonmagical. The parse rolled 1d10 + 10.
 */
export default class SoulFigurine extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Reserve of Life",
      activationType: "special",
      activationCondition: "When you drop to 0 Hit Points while attuned to the figurine: your Hit Points become the number rolled, and the figurine becomes nonmagical",
      overrideActivation: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      rangeSelf: true,
      targetType: "self",
      data: {
        healing: DDBEnricherData.basicDamagePart({ number: 2, denomination: 10, bonus: "10", types: ["healing"] }),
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
    return itemUses(this, "1");
  }

}
