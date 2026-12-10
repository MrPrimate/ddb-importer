import ReusableHandout from "./_ReusableHandout";
import { activityDuration, instantDuration } from "../data/ActivityShapes";

/**
 * Yserthrax's Corruption Poison Recipe (Where Evil Lives): the parsed save and force damage describe
 * a dose of the poison it teaches, so reading it spends nothing. The save is rolled on the dose; the
 * 3d6 force is dealt at the start of each of the poisoned creature's turns.
 */
export default class YserthraxsCorruptionPoisonRecipe extends ReusableHandout {

  override get activity(): IDDBActivityData {
    return {
      name: "Corruption Poison",
      primaryOnly: true,
      noConsumeTargets: true,
      activationType: "special",
      activationCondition: "A creature is subjected to a dose of the poison (made with alchemist's supplies or a poisoner's kit, 750 gp of materials and 1 hour)",
      overrideActivation: true,
      data: {
        // the parse read the crafting hour as the duration
        duration: activityDuration({ units: "minute", value: "1" }),
      },
    };
  }

  override async cleanup(): Promise<void> {
    const activities = (this.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {};
    const damage = Object.values(activities).find((activity) => activity.type === "damage");
    if (!damage) return;
    damage.name = "Corruption Poison: Start of Turn";
    damage.activation = {
      type: "special",
      value: null,
      condition: "At the start of each of the poisoned creature's turns",
      override: true,
    };
    damage.consumption = { ...damage.consumption, targets: [] } as I5eActivity["consumption"];
    damage.duration = instantDuration();
  }

}
