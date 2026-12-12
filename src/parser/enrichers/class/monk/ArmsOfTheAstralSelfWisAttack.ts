import DDBEnricherData from "../../data/DDBEnricherData";
import { attackPatch, damagePatch } from "../../data/ActivityShapes";

export default class ArmsOfTheAstralSelfWisAttack extends DDBEnricherData {
  override get activity(): IDDBActivityData {
    return {
      noConsumeTargets: true,
      noeffect: true,
      data: {
        attack: attackPatch({ ability: "wis" }),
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
