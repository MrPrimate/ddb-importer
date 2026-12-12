import DDBEnricherData from "../../data/DDBEnricherData";
import { damagePatch } from "../../data/ActivityShapes";

export default class SpellfireBurstRadiantFireFire extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.DAMAGE;
  }

  override get activity(): IDDBActivityData {
    return {
      noConsumeTargets: true,
      targetType: "creature",
      noeffect: true,
      activationType: "bonus",
      activationCondition: "Bonus action or when spending Sorcery Points in a Magic Action",
      data: {
        name: "Radiant Fire",
        damage: damagePatch({
          parts: [
            DDBEnricherData.basicDamagePart({
              customFormula: `@scale.${this.subclassIdentifier("Spellfire Sorcery")}.spellfire-burst-damage-dice`,
              types: ["radiant", "fire"],
            }),
          ],
        }),
      },
    };
  }

}
