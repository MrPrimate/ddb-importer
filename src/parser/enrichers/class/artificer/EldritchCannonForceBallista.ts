import DDBEnricherData from "../../data/DDBEnricherData";
import { rangePatch, usesPatch } from "../../data/ActivityShapes";

export default class EldritchCannonForceBallista extends DDBEnricherData {
  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.ATTACK;
  }

  override get activity(): IDDBActivityData {
    return {
      noTemplate: true,
      targetType: "creature",
      data: {
        description: {
          chatFlavor: "On hit pushed 5 ft away.",
        },
        range: rangePatch({ units: "ft", value: 120 }),
        target: {},
        attack: {
          ability: "int",
          type: {
            value: "ranged",
            classification: "spell",
          },
        },
        damage: {
          parts: [
            DDBEnricherData.basicDamagePart({
              customFormula: `@scale.${this.subclassIdentifier("Artillerist")}.eldritch-cannon`,
              type: "force",
            }),
          ],
        },
      },
    };
  }

  override get override(): IDDBOverrideData {
    return {
      uses: usesPatch({ spent: null, max: "" }),
    };
  }
}
