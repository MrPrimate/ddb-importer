import DDBEnricherData from "../data/DDBEnricherData";
import { setItemCastDetails } from "./_ItemActivities";
import { activityActivation, selfEnchant } from "../data/ActivityShapes";

/**
 * Universal Pantograph: Arcana Unleashed item, once Clone has been cast the clone
 * grows inside the pantograph, an enchantment that renames it, hides the Clone cast, and turns the
 * activity into Complete Clone Growth, which ends it after the clone's 120 days. The Clone cast's
 * material is the item's own cost, 100 GP of diamond dust, named on its condition.
 */
export default class UniversalPantograph extends DDBEnricherData {

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, {
      Clone: {
        // the spell's own hour-long casting time, which the condition has to restate
        activation: activityActivation({
          type: "hour",
          value: 1,
          condition: "A creature inside the closed pantograph, sprinkled with diamond dust worth at least 100 GP, which the spell consumes",
        }),
      },
    });
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: { name: "Grow Clone", type: DDBEnricherData.ACTIVITY_TYPES.ENCHANT },
        build: { generateActivation: true, generateConsumption: false },
        overrides: {
          activationType: "special",
          activationCondition: "After the Clone spell's casting time is completed",
          noConsumeTargets: true,
          noTemplate: true,
          targetType: "self",
          allowMagical: true,
          data: {
            enchant: selfEnchant(),
          },
        },
      },
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Grow Clone",
        type: "enchant",
        activityMatch: "Grow Clone",
        options: {
          description: "Use Complete Clone Growth after 120 days have passed to complete the clone's growth and restore the pantograph to normal operation.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.overrideChange("Complete Clone Growth", 20, "activities[enchant].name"),
          DDBEnricherData.ChangeHelper.overrideChange("0", 20, "activities[cast].visibility.level.max"),
          DDBEnricherData.ChangeHelper.overrideChange("Clone Growth in Progress", 20, "name"),
        ],
      },
    ];
  }

}
