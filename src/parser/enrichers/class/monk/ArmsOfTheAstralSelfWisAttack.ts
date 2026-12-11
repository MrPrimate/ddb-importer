import DDBEnricherData from "../../data/DDBEnricherData";
import { attackPatch } from "../../data/ActivityShapes";

export default class ArmsOfTheAstralSelfWisAttack extends DDBEnricherData {
  override get activity(): IDDBActivityData {
    return {
      noConsumeTargets: true,
      noeffect: true,
      data: {
        attack: attackPatch({ ability: "wis" }),
        damage: {
          parts: [DDBEnricherData.basicDamagePart({
            customFormula: `@scale.${this.classIdentifier("Monk")}.die.die + @mod`,
            types: ["force"],
          })],
        },
      },
    };
  }
}
