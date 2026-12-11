import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";
import { activityDuration, targetPatch } from "../data/ActivityShapes";

/**
 * Waterskin of Voices (The Griffon's Saddlebag: Book Two): found with 1d6 + 4 servings, at their
 * maximum of 10 here (reduce by hand), none restored. Drinking one (an action, Drink a Serving) makes
 * the next 25 words you speak within 10 minutes sound like a chosen voice; a DC 20 Wisdom (Insight)
 * check notices, and a creature whose voice it is knows.
 */
export default class WaterskinOfVoices extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Drink a Serving",
      activationType: "action",
      activationCondition: "Choose a voice you have heard or imagine: your next 25 words sound like it. A DC 20 Wisdom (Insight) check reveals the alteration, and the voice's owner knows it is altered",
      addItemConsume: true,
      itemConsumeValue: "1",
      targetType: "self",
      rangeSelf: true,
      data: {
        target: targetPatch({ type: "self", count: "", choice: false, special: "", override: true }),
        duration: activityDuration({ units: "minute", value: "10", special: "Or until you have spoken 25 words" }),
      } as Partial<I5eActivity>,
    };
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "10");
  }

}
