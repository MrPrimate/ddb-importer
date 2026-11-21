import DDBEnricherData from "../data/DDBEnricherData";

export default class BoonOfFortitude extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Healing Bonus",
      type: DDBEnricherData.ACTIVITY_TYPES.HEAL,
      targetType: "self",
      rangeSelf: true,
      activationType: "special",
      activationCondition: "Once a turn",
      data: {
        healing: DDBEnricherData.basicDamagePart({ bonus: "@abilities.con.mod", type: "healing" }),
      },
    };
  }

}
