import ArcaneShotOption from "./ArcaneShotOption";
import { damagePatch, rangePatch } from "../../data/ActivityShapes";

export default class SeekingArrow extends ArcaneShotOption {

  override get activity(): IDDBActivityData {
    return {
      data: {
        damage: damagePatch({
          onSave: "half",
          critical: true,
          parts: [
            SeekingArrow.basicDamagePart({
              customFormula: `@scale.${this.subclassIdentifier("Arcane Archer")}.minor-damage`,
              types: ["piercing"],
            }),
          ],
        }),
        range: rangePatch({ units: "spec", value: null }),
      },
    };
  }

}
