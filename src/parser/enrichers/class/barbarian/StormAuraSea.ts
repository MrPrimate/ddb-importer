import DDBEnricherData from "../../data/DDBEnricherData";
import _StormAura from "./_StormAura";
import { activitySave, damagePatch, targetPatch, templatePatch } from "../../data/ActivityShapes";

export default class StormAuraSea extends _StormAura {

  override get element(): string {
    return "lightning";
  }

  override get tundra(): string {
    return "Sea";
  }

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      activationType: "bonus",
      rangeSelf: true,
      data: {
        damage: damagePatch({
          parts: [
            DDBEnricherData.basicDamagePart({
              customFormula: `@scale.${this.subclassIdentifier("Path of the Storm Herald")}.storm-aura-sea`,
              types: [this.element],
            }),
          ],
        }),
        save: activitySave({
          ability: ["dex"],
          calculation: "con",
        }),
        target: targetPatch({
          type: "creature",
          count: "1",
          choice: true,
          template: templatePatch({ contiguous: false, type: "radius", size: "10", units: "ft" }),
        }),
      },
    };
  }
}
