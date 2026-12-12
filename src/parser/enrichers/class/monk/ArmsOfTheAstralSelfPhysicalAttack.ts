import DDBEnricherData from "../../data/DDBEnricherData";
import { attackPatch, damagePatch } from "../../data/ActivityShapes";

export default class ArmsOfTheAstralSelfPhysicalAttack extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      noConsumeTargets: true,
      noeffect: true,
      data: {
        attack: attackPatch({ ability: "" }),
        damage: damagePatch({
          parts: [DDBEnricherData.basicDamagePart({
            customFormula: `@scale.${this.classIdentifier("Monk")}.die.die + @mod`,
            types: ["force"],
          })],
        }),
      },
    };
  }

}
