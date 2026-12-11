import DDBEnricherData from "../data/DDBEnricherData";
import { activityActivation, activityRoll } from "../data/ActivityShapes";

/**
 * Valda's Spire Player Pack 2 Metabolistic Magic, the "Arcane Skill" DDB action: after failing a
 * D20 Test, expend a spell slot of any level for a bonus of 2 plus the slot's level. Scaling from
 * a level 1 slot makes `@scaling` the slot level. dnd5e's spell slot consumption cannot reach Pact
 * Magic slots, so a character with Pact Magic gets a second activity spending one.
 */
export default class ArcaneSkill extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (!this.hasClassFeature({ featureName: "Pact Magic" })) return [];
    return [
      {
        init: {
          name: "Arcane Skill (Pact Magic)",
          type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        },
        build: {
          generateConsumption: true,
          generateActivation: true,
          generateRoll: true,
          rollOverride: activityRoll({ formula: "2 + @spells.pact.level", name: "Arcane Skill Bonus" }),
          activationOverride: activityActivation({ type: "special", value: 1, condition: "You fail a D20 Test" }),
          consumptionOverride: {
            targets: [
              { type: "attribute", target: "spells.pact.value", value: "1", scaling: { mode: "", formula: "" } },
            ],
            scaling: { allowed: false, max: "" },
          },
        },
      },
    ];
  }

  override get activity(): IDDBActivityData {
    return {
      activationType: "special",
      activationCondition: "You fail a D20 Test",
      addConsumptionScalingMax: "9",
      additionalConsumptionTargets: [
        { type: "spellSlots", value: "1", target: "1", scaling: { mode: "level", formula: "" } },
      ],
      data: {
        roll: activityRoll({ formula: "2 + @scaling", name: "Arcane Skill Bonus" }),
      },
    };
  }

}
