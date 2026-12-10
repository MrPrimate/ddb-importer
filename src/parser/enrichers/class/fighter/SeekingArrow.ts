import ArcaneShotOption from "./ArcaneShotOption";
import { rangePatch } from "../../data/ActivityShapes";

export default class SeekingArrow extends ArcaneShotOption {

  override get activity(): IDDBActivityData {
    return {
      data: {
        damage: {
          critical: { allow: true },
          onSave: "half",
          parts: [
            SeekingArrow.basicDamagePart({
              customFormula: `@scale.${this.subclassIdentifier("Arcane Archer")}.minor-damage`,
              types: ["piercing"],
            }),
          ],
        },
        range: rangePatch({ units: "spec", value: null }),
      },
    };
  }

}
