import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Hag-Stitched Troll Armor (Monsters of Drakkenheim), hide, leather and DDB's unsized record: +1 AC
 * (DDB's) and 50 charges regained at dawn (DDB's). At the start of your turn, with no action, you
 * can spend 1 to 10 charges to regain 1 Hit Point each: a heal of `@scaling` (the charges spent)
 * whose consumption scales up to 10. Acid or Fire damage taken while wearing it drains a charge per
 * point, spent through a second activity scaled to the damage.
 */
export default class HagStitchedTrollArmor extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Troll Regeneration",
      activationType: "special",
      activationCondition: "At the start of your turn while wearing the armor, no action required: spend 1 to 10 charges (set the scaling) to regain 1 Hit Point for each",
      overrideActivation: true,
      targetSelf: true,
      rangeSelf: true,
      noTemplate: true,
      noConsumeTargets: false,
      addItemConsume: true,
      itemConsumeValue: "1",
      addScalingMode: "amount",
      addScalingFormula: "1",
      addConsumptionScalingMax: "10",
      noeffect: true,
      data: {
        healing: DDBEnricherData.basicDamagePart({ customFormula: "@scaling", types: ["healing"] }),
        duration: instantDuration(),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const drain = itemFeature("Acid or Fire Damage: Lose Charges", {
      condition: "You take Acid or Fire damage while wearing the armor: it loses 1 charge for each point taken (set the scaling to the damage taken or the charges left, whichever is lower)",
      charges: "1",
    });
    drain.overrides = {
      ...drain.overrides,
      addScalingMode: "amount",
      addScalingFormula: "1",
      addConsumptionScalingMax: "@item.uses.value",
      // the charges drain whenever the armor is worn, attuned or not
      data: { ...(drain.overrides?.data ?? {}), visibility: { requireMagic: false } as I5eActivity["visibility"] },
    };
    return [drain];
  }

}
