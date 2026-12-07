import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity } from "./_ItemActivities";

/**
 * Enchantment Breaker (The Griffon's Saddlebag: Book One): when a spell restores your Hit Points, a
 * Reaction repeats a save against an Enchantment spell affecting you (Break the Enchantment). When you
 * fail a save against an Enchantment spell, a Reaction lets you and your allies within 10 feet that the
 * spell targeted reroll it (Shatter Enchantment), on its own use that returns after 1d4 days (rolled,
 * restored by hand).
 */
export default class EnchantmentBreaker extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Break the Enchantment",
      activationType: "reaction",
      activationCondition: "A spell restores your Hit Points: repeat a save against an Enchantment spell currently affecting you",
      overrideActivation: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      overrideTarget: true,
      data: { duration: { value: "", units: "inst", special: "", override: true } } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity("Shatter Enchantment", DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        noConsumeTargets: false,
        addActivityConsume: true,
        data: {
          uses: { spent: 0, max: "1", recovery: [] },
          duration: { value: "", units: "inst", special: "", override: true },
          roll: { prompt: false, visible: true, formula: "1d4", name: "Days Until Reuse" },
        } as Partial<I5eActivity>,
      }, {
        activationOverride: {
          type: "reaction",
          value: 1,
          condition: "You fail a save against an Enchantment spell: you and your allies within 10 feet the spell targeted reroll the save. The use returns after the rolled number of days (by hand)",
        },
        targetOverride: {
          override: true,
          affects: { type: "ally", count: "", choice: false, special: "You and allies the spell targeted" },
          template: { type: "radius", size: "10", units: "ft", count: "1", contiguous: false },
        } as IDDBActivityBuild["targetOverride"],
      }),
    ];
  }

}
