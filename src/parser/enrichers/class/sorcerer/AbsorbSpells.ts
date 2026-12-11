import DDBEnricherData from "../../data/DDBEnricherData";
import { itemUsesTarget } from "../../data/ActivityShapes";

export default class AbsorbSpells extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Regain Sorcery Points",
      activationType: "special",
      additionalConsumptionTargets: [
        itemUsesTarget("-1d4", "feat:sorcery-points"),
      ],
    };
  }

}
