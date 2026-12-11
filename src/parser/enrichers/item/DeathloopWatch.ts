import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";
import { instantDuration, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Deathloop Watch (The Griffon's Saddlebag: Book Two): when you die with the watch on your person it
 * returns you to life with 1 hit point, able to stand up at once, and one of its three glass panes
 * cracks for good. The panes are the item's uses, spent by Reverse Time and never regained; each
 * cracked pane is a cumulative 25 percent chance the watch fails (roll d100 against 25 times the
 * cracked panes). With all three cracked it becomes nonmagical.
 */
export default class DeathloopWatch extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Reverse Time",
      activationType: "special",
      activationCondition: "When you die with the watch on your person. Before using it, roll d100: on 25 times the number of cracked panes or lower the watch fails. Otherwise you return to life with 1 hit point and can stand up immediately, and a pane cracks",
      overrideActivation: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      rangeSelf: true,
      targetType: "self",
      data: {
        healing: DDBEnricherData.basicDamagePart({ customFormula: "1", types: ["healing"] }),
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
    return itemUses(this, "3");
  }

}
