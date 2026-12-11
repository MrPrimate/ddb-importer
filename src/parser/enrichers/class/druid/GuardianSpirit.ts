import DDBEnricherData from "../../data/DDBEnricherData";
import { activityActivation } from "../../data/ActivityShapes";

export default class GuardianSpirit extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Temp HP",
          type: DDBEnricherData.ACTIVITY_TYPES.HEAL,
        },
        build: {
          generateConsumption: false,
          generateTarget: true,
          generateRange: false,
          generateActivation: true,
          generateDamage: false,
          generateHealing: true,
          activationOverride: activityActivation({
            type: "special",
            value: 1,
          }),
          healingPart: DDBEnricherData.basicDamagePart({
            customFormula: `@classes.${this.classIdentifier("Druid")}.levels / 2`,
            type: "tempHP",
          }),
        },
      },
    ];
  }

}

