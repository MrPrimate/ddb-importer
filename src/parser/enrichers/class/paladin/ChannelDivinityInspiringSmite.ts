import DDBEnricherData from "../../data/DDBEnricherData";
import { rangePatch } from "../../data/ActivityShapes";

export default class ChannelDivinityInspiringSmite extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      targetType: "creature",
      activationType: "special",
      activationCondition: "Immediately after you cast Divine Smite",
      addItemConsume: true,
      data: {
        healing: DDBEnricherData.basicDamagePart({ number: 2, denomination: 8, bonus: `@classes.${this.classIdentifier("Paladin")}.levels`, type: "temphp" }),
        range: rangePatch({ units: "ft", value: 30 }),
      },
    };
  }

}
