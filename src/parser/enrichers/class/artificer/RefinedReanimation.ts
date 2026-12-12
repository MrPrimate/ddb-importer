import DDBEnricherData from "../../data/DDBEnricherData";
import { activityConsumption, castSpellPatch } from "../../data/ActivityShapes";

export default class RefinedReanimation extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.CAST;
  }

  override get activity(): IDDBActivityData {
    return {
      addSpellUuid: "Raise Dead",
      addItemConsume: true,
      itemConsumeValue: 1,
      data: {
        spell: castSpellPatch({ spellbook: true }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return[
      {
        init: {
          name: "Life Transfer: Healing",
          type: DDBEnricherData.ACTIVITY_TYPES.HEAL,
        },
        build: {
          generateHealing: true,
          generateRange: false,
          generateActivation: true,
          generateTarget: true,
        },
        overrides: {
          activationType: "reaction",
          targetType: "self",
          noConsumeTargets: true,
          activationCondition: "When you or your companion take damage",
          data: {
            healing: DDBEnricherData.basicDamagePart({
              customFormula: "@scaling",
              types: ["healing"],
            }),
            consumption: activityConsumption({ scaling: `@classes.${this.classIdentifier("Artificer")}.levels * 5` }),
          },
        },
      },
    ];
  }

}
