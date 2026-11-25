import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Resistance to necrotic damage for 8 hours. The immunity to shadow corruption and the Advantage on
 * saves against Strength or hit point maximum reduction are text, as dnd5e has no key for either.
 */
export default class ShadowAdaptation extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      targetType: "self",
      overrideTarget: true,
    };
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Shadow Adaptation",
        activityMatch: "Cast",
        options: {
          description: "Immune to shadow corruption and Resistance to necrotic damage. Advantage on saving throws against effects that reduce your Strength score or hit point maximum.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.damageResistanceChange("necrotic"),
        ],
      },
    ];
  }

}
