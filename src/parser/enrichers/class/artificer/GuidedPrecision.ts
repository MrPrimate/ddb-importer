import DDBEnricherData from "../../data/DDBEnricherData";
import { damagePatch, limitedUses } from "../../data/ActivityShapes";

export default class GuidedPrecision extends DDBEnricherData {
  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.DAMAGE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Bonus Damage",
      activationType: "special",
      targetType: "creature",
      data: {
        damage: damagePatch({
          parts: [
            DDBEnricherData.basicDamagePart({
              bonus: "@abilities.int.mod",
              types: DDBEnricherData.allDamageTypes(),
            }),
          ],
        }),
      },
    };
  }

  // once per turn; DDB ships no action for the feature so the uses are spelled out
  override get override(): IDDBOverrideData {
    return {
      uses: limitedUses({ max: "1", spent: null, period: "turn" }),
    };
  }

}
