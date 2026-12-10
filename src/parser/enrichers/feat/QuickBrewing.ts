import DDBEnricherData from "../data/DDBEnricherData";
import { rangePatch } from "../data/ActivityShapes";

/**
 * Northlands Brewer, the "Quick Brewing" DDB action: finishing a Long Rest with Brewer's Supplies,
 * brew a mead that grants Temporary Hit Points equal to your Proficiency Bonus to the creature that
 * drinks it (a Utilize action) before your next Long Rest starts.
 */
export default class QuickBrewing extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      activationType: "longRest",
      activationCondition: "You have Brewer's Supplies: brew an invigorating mead",
      targetType: "self",
      rangeSelf: true,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: { name: "Drink Mead", type: DDBEnricherData.ACTIVITY_TYPES.HEAL },
        build: {
          generateTarget: true,
          generateActivation: true,
          generateHealing: true,
          activationOverride: { type: "action", value: 1, condition: "A creature drinks your mead (Utilize action)" },
          healingPart: DDBEnricherData.basicDamagePart({ customFormula: "@prof", types: ["temphp"] }),
        },
        overrides: { targetType: "creature", data: { range: rangePatch({ units: "touch", override: true }) } },
      },
    ];
  }

}
