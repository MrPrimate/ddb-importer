import DDBEnricherData from "../data/DDBEnricherData";
import { rollPatch, targetPatch } from "../data/ActivityShapes";

export default class Backlash extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Creature Save vs Damage",
      removeSpellSlotConsume: true,
      noConsumeTargets: true,
      // part of the same reaction as the cast, not a second one
      activationType: "special",
      activationCondition: "The triggering damage was from a creature within range",
      overrideActivation: true,
      targetType: "creature",
      data: {
        sort: 2,
        target: targetPatch({ count: "1" }),
      },
    };
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Cast",
          type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        },
        build: {
          generateAttack: false,
          onsave: false,
          noeffect: true,
        },
        overrides: {
          activationType: "reaction",
          overrideActivation: true,
          data: {
            sort: 1,
            roll: rollPatch({ formula: "(@item.level)d6 + @attributes.spell.mod", name: "Damage reduction" }),
          },
        },
      },
    ];
  }


}
