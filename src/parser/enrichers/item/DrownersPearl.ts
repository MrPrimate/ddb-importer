import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";
import { activityDuration, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Drowner's Pearl (The Griffon's Saddlebag: Book Two): held in your mouth, it lets you survive 1
 * more minute before suffocating when you run out of breath or choke underwater, and then turns to
 * dust: one use.
 */
export default class DrownersPearl extends DDBEnricherData {

  // a trinket consumable, so dnd5e deletes the item when its one use is spent
  override get documentStub(): IDDBDocumentStub {
    return {
      documentType: "consumable",
      parsingType: "consumable",
      systemType: { value: "trinket" },
    };
  }

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Hold Breath",
      activationType: "special",
      activationCondition: "When you run out of breath or begin to choke underwater with the pearl in your mouth: you survive 1 more minute before you suffocate, and the pearl turns to dust",
      overrideActivation: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      rangeSelf: true,
      targetType: "self",
      data: {
        duration: activityDuration({ units: "minute", value: "1" }),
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
    const uses = itemUses(this, "1");
    return { ...uses, uses: { ...uses.uses, autoDestroy: true } };
  }

}
