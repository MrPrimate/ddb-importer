import DDBEnricherData from "../../data/DDBEnricherData";
import { damagePatch, descriptionPatch, usesPatch } from "../../data/ActivityShapes";

export default class EldritchCannonFlamethrower extends DDBEnricherData {
  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      targetType: "creature",
      data: {
        description: descriptionPatch({ chatFlavor: "Ignites flammable objects." }),
        damage: damagePatch({
          onSave: "half",
          parts: [
            DDBEnricherData.basicDamagePart({
              customFormula: `@scale.${this.subclassIdentifier("Artillerist")}.eldritch-cannon`,
              type: "fire",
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
