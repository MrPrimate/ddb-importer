import DDBEnricherData from "../data/DDBEnricherData";
import FloweringBlossomRod from "./FloweringBlossomRod";
import { itemActivity } from "./_ItemActivities";
import { selfRange } from "../data/ActivityShapes";

/**
 * AU rod, the Somniferous stage: the Flowering rod's casts, plus a once-per-dawn puff of sleep
 * pollen in a 30-foot Emanation from you, creatures of your choice making a DC 17 Constitution save
 * or falling Unconscious for 1 hour. DDB's parsed save keeps its use and effect but took the
 * rejuvenation's 5-foot Cube as its area; the rejuvenation is its own at-will utility.
 */
export default class SomniferousBlossomRod extends FloweringBlossomRod {

  override get type(): IDDBActivityType | null {
    return null;
  }

  override get activity(): IDDBActivityData | null {
    return {
      name: "Sleep Pollen",
      activationType: "action",
      data: {
        range: selfRange(),
        target: {
          override: true,
          template: { count: "1", contiguous: false, type: "radius", size: "30", width: "", height: "", units: "ft" },
          affects: { count: "", type: "creature", choice: true, special: "Creatures of your choice" },
        },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const rejuvenate = FloweringBlossomRod.rejuvenatePlants();
    return [
      itemActivity("Rejuvenate Plants", DDBEnricherData.ACTIVITY_TYPES.UTILITY, rejuvenate, {
        activationOverride: { type: "action", value: 1, condition: "" },
      }),
    ];
  }

}
