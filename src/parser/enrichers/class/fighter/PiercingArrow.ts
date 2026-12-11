import ArcaneShotOption from "./ArcaneShotOption";
import { rangePatch, targetPatch, templatePatch } from "../../data/ActivityShapes";

export default class PiercingArrow extends ArcaneShotOption {

  override get activity(): IDDBActivityData {
    return {
      data: {
        damage: {
          critical: { allow: true },
          onSave: "half",
          parts: [
            PiercingArrow.basicDamagePart({
              customFormula: `@scale.${this.subclassIdentifier("Arcane Archer")}.minor-damage`,
              types: ["piercing"],
            }),
          ],
        },
        range: rangePatch({ units: "self", value: null }),
        target: targetPatch({
          template: templatePatch({ width: "1" }),
        }),
      },
    };
  }

}
