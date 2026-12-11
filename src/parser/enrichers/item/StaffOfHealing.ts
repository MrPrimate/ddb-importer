import DDBEnricherData from "../data/DDBEnricherData";
import { activityConsumption, itemUsesTarget } from "../data/ActivityShapes";

export default class StaffOfHealing extends DDBEnricherData {
  override async customFunction({ name, activity } : ICustomFunctionOptions) {
    if (name === "Cure Wounds" && activity?.data) {
      const update = {
        consumption: activityConsumption({
          targets: [itemUsesTarget("1", "", { scalingMode: "amount" })],
          scaling: "4",
          spellSlot: false,
        }),
      } as Partial<I5eActivity>;
      activity.data = foundry.utils.mergeObject(activity.data, update) as Partial<I5eActivity>;
    }
  }
}
