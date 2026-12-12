import DDBEnricherData from "../../data/DDBEnricherData";
import { attackPatch, damagePatch } from "../../data/ActivityShapes";

export default class HornedRepose extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.ATTACK;
  }

  override get useDefaultAdditionalActivities(): boolean {
    return false;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Horned Repose (Str.)",
      useActivitySnippet: true,
      targetType: "creature",
      activationType: "reaction",
      activationCondition: "An enemy within 5 ft misses you with a melee attack",
      data: {
        attack: attackPatch({ ability: "str", type: "melee", classification: "unarmed" }),
        damage: damagePatch({
          includeBase: false,
          parts: [
            DDBEnricherData.basicDamagePart({
              // finesse horns; +proficiency to damage from level 10
              // a roll formula has no ternary: proficiency is added from level 10
              customFormula: "1d6 + @mod + (@prof * min(1, floor(@details.level / 10)))",
              types: ["piercing"],
            }),
          ],
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        duplicate: true,
        overrides: {
          name: "Horned Repose (Dex.)",
          useActivitySnippet: true,
          data: {
            attack: attackPatch({ ability: "dex" }),
          },
        },
      },
    ];
  }

}
