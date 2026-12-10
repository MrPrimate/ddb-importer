import DDBEnricherData from "../../data/DDBEnricherData";
import { rangePatch } from "../../data/ActivityShapes";

export default class ChannelDivinityFortifyingSpell extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      targetType: "creature",
      activationType: "special",
      activationCondition: "When you cast a spell",
      data: {
        healing: DDBEnricherData.basicDamagePart({
          number: 2,
          denomination: 8,
          bonus: `@classes.${this.classIdentifier("Cleric")}.levels`,
          types: ["temphp"],
        }),
        range: rangePatch({ units: "spec" }),
      },
    };
  }

}
