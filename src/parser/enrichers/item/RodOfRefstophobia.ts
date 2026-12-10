import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";
import { selfRange } from "../data/ActivityShapes";

/**
 * Rod of Refstophobia (The Griffon's Saddlebag: Book Two): an action and its command word push away
 * freestanding, nonliving liquids within 10 feet of the rod. It works for up to 1 hour, all at once or
 * in increments of at least 1 minute: a pool of 60 minutes, the minutes spent by scaling (Repel
 * Liquids, DDB's utility renamed). It regains 15 minutes for every 12 hours inactive (by hand).
 */
export default class RodOfRefstophobia extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Repel Liquids",
      activationType: "action",
      activationCondition: "While holding the rod, speak its command word: freestanding, nonliving liquids within 10 feet of the rod are pushed away. Scale it to the minutes used (at least 1). The rod regains 15 minutes for every 12 hours it is inactive (by hand)",
      overrideActivation: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      addScalingMode: "amount",
      addScalingFormula: "1",
      addConsumptionScalingMax: "60",
      data: {
        range: selfRange(),
        duration: { value: "", units: "spec", special: "The minutes spent", override: true },
      } as Partial<I5eActivity>,
    };
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "60");
  }

}
