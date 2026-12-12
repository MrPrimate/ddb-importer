import DDBEnricherData from "../../data/DDBEnricherData";
import { damagePatch } from "../../data/ActivityShapes";

export default class EntrancingMovementDamage extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.DAMAGE;
  }

  override get activity(): IDDBActivityData {
    return {
      targetType: "enemy",
      activationType: "special",
      activationCondition: "A creature hits you with an Opportunity Attack, or hits you while you benefit from the Dodge action",
      data: {
        damage: damagePatch({
          parts: [
            DDBEnricherData.basicDamagePart({
              customFormula: `@abilities.cha.mod + floor(@classes.${this.classIdentifier("Bard")}.levels / 2)`,
              types: ["psychic"],
            }),
          ],
        }),
      },
    };
  }

}
