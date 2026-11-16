import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Frontiers of Eberron Orb Expert, the "Fortune Teller" DDB action. The prescience die is rolled
 * when a rest ends; spending it later, on a spell cast through an Orb, uses the feat's once per
 * rest use. The player adds the recorded number to the attack or takes it off the save by hand.
 */
export default class OrbExpertFortuneTeller extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      // the id DDB's matching action gave the activity before this enricher, kept for re-imports
      // and as the long rest forward's target
      id: "rollOrExFoTefNe0",
      name: "Prescience Roll",
      activationType: "shortRest",
      activationCondition: "You finish a Short or Long Rest; record the result",
      targetType: "self",
      noConsumeTargets: true,
      data: {
        roll: {
          prompt: false,
          visible: true,
          name: "Prescience Roll",
          formula: "1d6",
        },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Apply Prescience",
          type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        },
        build: {
          generateActivation: true,
          generateConsumption: false,
          generateTarget: true,
          activationOverride: {
            type: "special",
            value: null,
            condition: "Before the attack roll or saving throw of a spell you cast using an Orb as a Spellcasting Focus: add the prescience roll to the spell attack, or subtract it from one target's save",
          },
        },
        overrides: {
          targetType: "self",
          addItemConsume: true,
        },
      },
      DDBEnricherData.longRestForward({
        targetId: "rollOrExFoTefNe0",
        name: "Prescience Roll",
        condition: "You finish a Long Rest; record the result",
      }),
    ];
  }

}
