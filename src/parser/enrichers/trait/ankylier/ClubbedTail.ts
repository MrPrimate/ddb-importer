import DDBEnricherData from "../../data/DDBEnricherData";
import { attackPatch, damagePatch } from "../../data/ActivityShapes";

export default class ClubbedTail extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.ATTACK;
  }

  override get activity(): IDDBActivityData {
    return {
      targetType: "creature",
      activationType: "special",
      activationCondition: "Replace one of your attacks",
      data: {
        attack: attackPatch({ ability: "str", type: "melee", classification: "unarmed" }),
        damage: damagePatch({
          includeBase: false,
          parts: [
            DDBEnricherData.basicDamagePart({
              // +proficiency bonus from level 10
              // a roll formula has no ternary: proficiency is added from level 10
              customFormula: "1d6 + @mod + (@prof * min(1, floor(@details.level / 10)))",
              types: ["bludgeoning"],
            }),
          ],
        }),
      },
    };
  }

}
