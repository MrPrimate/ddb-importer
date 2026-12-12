import DDBEnricherData from "../../data/DDBEnricherData";
import { attackPatch, damagePatch, descriptionPatch, rangePatch, usesPatch } from "../../data/ActivityShapes";

export default class EldritchCannonForceBallista extends DDBEnricherData {
  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.ATTACK;
  }

  override get activity(): IDDBActivityData {
    return {
      noTemplate: true,
      targetType: "creature",
      data: {
        description: descriptionPatch({ chatFlavor: "On hit pushed 5 ft away." }),
        range: rangePatch({ units: "ft", value: 120 }),
        target: {},
        attack: attackPatch({ ability: "int", type: "ranged", classification: "spell" }),
        damage: damagePatch({
          parts: [
            DDBEnricherData.basicDamagePart({
              customFormula: `@scale.${this.subclassIdentifier("Artillerist")}.eldritch-cannon`,
              type: "force",
            }),
          ],
        }),
      },
    };
  }

  override get override(): IDDBOverrideData {
    return {
      uses: usesPatch({ spent: null, max: "" }),
    };
  }
}
