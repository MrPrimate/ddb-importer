import DDBEnricherData from "../data/DDBEnricherData";
import { activitySave, damagePatch, rangePatch } from "../data/ActivityShapes";

export default class BloodAmulet extends DDBEnricherData {
  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.DAMAGE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Extra Necrotic Damage",
      targetType: "creature",
      activationType: "special",
      activationCondition: "When you deal damage to a creature",
      addItemConsume: true,
      noTemplate: true,
      data: {
        damage: damagePatch({
          parts: [
            DDBEnricherData.basicDamagePart({ number: 2, denomination: 10, type: "necrotic", scalingMode: "none" }),
          ],
        }),
        range: rangePatch({ units: "spec" }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: { name: "Exhaustion Save", type: DDBEnricherData.ACTIVITY_TYPES.SAVE },
        build: {
          generateSave: true,
          generateActivation: true,
          generateConsumption: false,
          saveOverride: activitySave({ ability: ["con"], dc: "15" }),
        },
        overrides: {
          targetType: "creature",
          activationType: "special",
          noConsumeTargets: true,
          noTemplate: true,
          data: { range: rangePatch({ units: "spec" }) },
        },
      },
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Exhaustion (Blood Amulet)",
        activityMatch: "Exhaustion Save",
        statuses: ["Exhaustion"],
        options: { transfer: false, description: "The target gains 1 Exhaustion level." },
      },
    ];
  }
}
