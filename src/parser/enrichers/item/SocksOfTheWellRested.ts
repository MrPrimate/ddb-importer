import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Socks of the Well-Rested (The Griffon's Saddlebag: Book One): finishing a Long Rest wearing both socks
 * grants 1d8 + your Constitution modifier Temporary Hit Points (Well Rested, a long-rest heal).
 */
export default class SocksOfTheWellRested extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Well Rested",
      activationType: "longRest",
      activationCondition: "You finish a Long Rest wearing both socks",
      rangeSelf: true,
      targetType: "self",
      noConsumeTargets: true,
      noTemplate: true,
      data: {
        healing: DDBEnricherData.basicDamagePart({ number: 1, denomination: 8, bonus: "@abilities.con.mod", types: ["temphp"] }),
        duration: instantDuration(),
      },
    };
  }

}
