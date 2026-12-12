import DDBEnricherData from "../../data/DDBEnricherData";
import { damagePatch } from "../../data/ActivityShapes";

export default class SearUndead extends DDBEnricherData {
  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.DAMAGE;
  }

  override get activity(): IDDBActivityData {
    return {
      targetType: "creature",
      activationType: "special",
      activationCondition: "When you Turn Undead",
      data: {
        damage: damagePatch({
          parts: [
            DDBEnricherData.basicDamagePart({
              customFormula: "(@abilities.wis.mod)d8",
              types: ["radiant"],
            }),
          ],
        }),
      },
    };
  }

  override get override(): IDDBOverrideData {
    return {
      data: {
        "system.type.subtype": "channelDivinity",
      },
    };
  }
}
