import DDBEnricherData from "../../data/DDBEnricherData";
import { activitySave } from "../../data/ActivityShapes";

export default class ForgedHeartFlurryOfBlows extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Forged Heart Flurry of Blows",
      targetType: "creature",
      activationType: "special",
      activationCondition: "You hit a creature with an Unarmed Strike granted by Flurry of Blows",
      noConsumeTargets: true,
      data: {
        save: activitySave({
          ability: ["str"],
          calculation: "wis",
        }),
        damage: {
          onSave: "none",
          parts: [],
        },
      },
    };
  }

  override get override(): IDDBOverrideData {
    return {
      data: {
        flags: {
          ddbimporter: {
            skipScale: true,
          },
        },
      },
    };
  }

}
