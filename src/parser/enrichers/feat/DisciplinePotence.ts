import DDBEnricherData from "../data/DDBEnricherData";
import { damagePatch } from "../data/ActivityShapes";

export default class DisciplinePotence extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.DAMAGE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Potence: Extra Damage",
      targetType: "creature",
      activationType: "special",
      activationCondition: "When you hit with a Melee weapon or Unarmed Strike as part of the Attack action on your turn",
      data: {
        damage: damagePatch({
          parts: [
            DDBEnricherData.basicDamagePart({
              bonus: "@prof",
              types: ["bludgeoning", "piercing", "slashing"],
            }),
          ],
        }),
      },
    };
  }

}
