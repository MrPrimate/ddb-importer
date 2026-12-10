import DDBEnricherData from "../../data/DDBEnricherData";
import _BloodCurse from "./_BloodCurse";
import { activityRoll } from "../../data/ActivityShapes";

export default class BloodCurseOfTheEyeless extends _BloodCurse {

  override get curseName(): string {
    return "Blood Curse of the Eyeless";
  }

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: this.curseName,
      targetType: "creature",
      targetCount: 1,
      activationType: "reaction",
      activationCondition: "A creature you can see within 30 feet of you makes an attack, and is not immune to the blinded condition",
      data: {
        roll: activityRoll({ formula: _BloodCurse.DIE, name: "Hemocraft Die" }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        duplicate: true,
        overrides: {
          name: this.amplifiedName,
          activationCondition: `A creature you can see within 30 feet of you makes an attack, and is not immune to the blinded condition. ${_BloodCurse.AMPLIFY_CONDITION}. Roll separately for each of the creature's attack rolls until the end of its turn.`,
        },
      },
      this.amplifyCostActivity,
    ];
  }

}
