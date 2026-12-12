import DDBEnricherData from "../data/DDBEnricherData";
import { durationPatch } from "../data/ActivityShapes";

/**
 * A potion from The Crooked Moon Part One. DDB parses a Drink utility that spends nothing, then
 * spends a potion on each spell it lists as well. Here Drink spends the potion and the stack's
 * quantity (`spendOwnQuantity`), so the item stays at quantity 0 and its follow-up activities and
 * casts stay usable once drunk. `drinkDuration` is how long the potion lasts. Subclasses with a
 * cleanup of their own call this one.
 */
export default abstract class CrookedMoonPotion extends DDBEnricherData {

  abstract get drinkDuration(): { value: string; units: TDurationUnit };

  /** Drink's effects are alternatives (the ordinary and the Heightened Potency one), so midi-qol
   * applies only the one picked rather than all of them */
  get chooseDrinkEffect(): boolean {
    return false;
  }

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Drink",
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      data: {
        duration: durationPatch({ ...this.drinkDuration, special: "", override: true }),
        ...(this.chooseDrinkEffect ? { midiProperties: { chooseEffects: true } } : {}),
      } as Partial<I5eActivity>,
    };
  }

  override get override(): IDDBOverrideData {
    return { spendOwnQuantity: true };
  }

  /** DDB links its potion-duration effect to the casts as well as to Drink: only drinking applies it. */
  override async cleanup(): Promise<void> {
    const activities = (this.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {};
    for (const activity of Object.values(activities)) {
      if (activity.type === "cast") activity.effects = [];
    }
  }

}
