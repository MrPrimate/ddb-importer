import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Frontiers of Eberron Winter Initiate, the "Life from Death" DDB action: Temporary Hit Points equal
 * to the Proficiency Bonus after taking Necrotic damage.
 */
export default class WinterInitiateLifeFromDeath extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      // the id DDB's matching action gave the activity before this enricher, kept for re-imports
      id: "utilityWILFDfNe0",
      name: "Life from Death",
      activationType: "special",
      activationCondition: "You take Necrotic damage",
      targetType: "self",
      rangeSelf: true,
      data: {
        healing: DDBEnricherData.basicDamagePart({ customFormula: "@prof", types: ["temphp"] }),
      },
    };
  }

}
