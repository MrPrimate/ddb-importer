import DDBEnricherData from "../data/DDBEnricherData";
import { activityActivation, activityConsumption, hitDiceTarget } from "../data/ActivityShapes";

export default class SpeedyRecovery extends DDBEnricherData {
  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return ["Smallest", "Largest"].map((size) => {
      return {
        init: {
          name: `Healing - ${size} Hit Die`,
          type: DDBEnricherData.ACTIVITY_TYPES.HEAL,
        },
        build: {
          generateConsumption: true,
          generateTarget: false,
          targetSelf: true,
          generateRange: false,
          generateActivation: true,
          generateDamage: false,
          generateHealing: true,
          activationOverride: activityActivation({
            type: "bonus",
          }),
          healingPart: DDBEnricherData.basicDamagePart({
            customFormula: `@consumed.hd`,
            type: "healing",
          }),
          consumptionOverride: activityConsumption({ targets: [hitDiceTarget(size.toLowerCase(), 1)] }),
        },
      };
    });
  }
}
