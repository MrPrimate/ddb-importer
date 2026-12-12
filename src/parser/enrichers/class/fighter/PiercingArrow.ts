import ArcaneShotOption from "./ArcaneShotOption";
import { damagePatch, rangePatch, targetPatch, templatePatch } from "../../data/ActivityShapes";

export default class PiercingArrow extends ArcaneShotOption {

  override get activity(): IDDBActivityData {
    return {
      data: {
        damage: damagePatch({
          onSave: "half",
          critical: true,
          parts: [
            PiercingArrow.basicDamagePart({
              customFormula: `@scale.${this.subclassIdentifier("Arcane Archer")}.minor-damage`,
              types: ["piercing"],
            }),
          ],
        }),
        range: rangePatch({ units: "self", value: null }),
        target: targetPatch({
          template: templatePatch({ width: "1" }),
        }),
      },
    };
  }

}
