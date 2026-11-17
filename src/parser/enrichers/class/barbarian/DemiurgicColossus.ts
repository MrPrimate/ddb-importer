import DDBEnricherData from "../../data/DDBEnricherData";

export default class DemiurgicColossus extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      targetType: "self",
      activationType: "special",
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Demiurgic Colossus",
        changes: [
          DDBEnricherData.ChangeHelper.overrideChange("huge", 20, "system.traits.size"),
        ],
      },
    ];
  }

}
