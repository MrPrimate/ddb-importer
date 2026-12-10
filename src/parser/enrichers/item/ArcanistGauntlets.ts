import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemUses } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Arcanist Gauntlets (The Griffon's Saddlebag: Book Two): a spellcasting focus. Casting with a slot
 * of 5th level or lower, roll a d6 (a free roll): equal to or above the slot level, the gauntlets
 * provide the slot. They provide up to 5 levels of slots a day, no two of the same level: the
 * item's 5 uses, spent per slot level (consumption scaling) when they provide it or when a failed
 * roll without the slot makes the spell fail, and returned at dawn; restoring the slot itself is by
 * hand.
 */
export default class ArcanistGauntlets extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Roll for the Slot",
      activationType: "special",
      activationCondition: "When you cast a spell with a slot of 5th level or lower: on a d6 equal to or above the slot level, the gauntlets provide the slot (use Provide the Slot). Below it, you expend your own slot; without that slot the spell fails and the slot still counts against the gauntlets (use Provide the Slot)",
      overrideActivation: true,
      noConsumeTargets: true,
      data: {
        roll: { prompt: false, visible: true, formula: "1d6", name: "Gauntlets Roll" },
        duration: instantDuration(),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const provide = itemFeature("Provide the Slot", {
      charges: "1",
      condition: "After a successful roll, or a failed one without the slot: spend one charge per slot level (no two slots of the same level each day)",
    });
    provide.overrides = { ...provide.overrides, addScalingMode: "amount", addScalingFormula: "1", addConsumptionScalingMax: "5" };
    return [provide];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "5", [{ period: "dawn", type: "recoverAll" }]);
  }

}
