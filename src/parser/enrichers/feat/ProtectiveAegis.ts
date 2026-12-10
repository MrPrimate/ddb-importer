import DDBEnricherData from "../data/DDBEnricherData";
import { rangePatch } from "../data/ActivityShapes";

/**
 * Northlands Blessing of Baldur, the "Protective Aegis" DDB action: once per Long Rest, a Reaction
 * when you or an ally within 10 feet takes damage reduces it by your Proficiency Bonus + Charisma
 * modifier (minimum 1). The reduction rolls as healing, as Deflect Attack does.
 */
export default class ProtectiveAegis extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      type: DDBEnricherData.ACTIVITY_TYPES.HEAL,
      activationType: "reaction",
      activationCondition: "You or an ally within 10 feet takes damage",
      targetType: "creature",
      targetCount: 1,
      addItemConsume: true,
      data: {
        range: rangePatch({ units: "ft", value: "10", override: true }),
        healing: DDBEnricherData.basicDamagePart({ customFormula: "max(1, @prof + @abilities.cha.mod)", types: ["healing"] }),
      },
    };
  }

}
