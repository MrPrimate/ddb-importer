import DDBEnricherData from "../../data/DDBEnricherData";
import _StormAura from "./_StormAura";
import { damagePatch, targetPatch, templatePatch } from "../../data/ActivityShapes";

export default class StormAuraDesert extends _StormAura {

  override get element(): string {
    return "fire";
  }

  override get tundra(): string {
    return "Desert";
  }


  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.DAMAGE;
  }

  override get activity(): IDDBActivityData {
    return {
      type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
      activationType: "bonus",
      rangeSelf: true,
      data: {
        damage: damagePatch({
          parts: [
            DDBEnricherData.basicDamagePart({
              customFormula: `@scale.${this.subclassIdentifier("Path of the Storm Herald")}.storm-aura-desert`,
              types: [this.element],
            }),
          ],
        }),
        target: targetPatch({
          type: "creature",
          template: templatePatch({ contiguous: false, type: "radius", size: "10", units: "ft" }),
        }),
      },
    };
  }

}
