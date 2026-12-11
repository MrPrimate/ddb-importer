import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { consumptionPatch, itemUsesTarget } from "../data/ActivityShapes";

/**
 * Shadowed Thieves' Tools (Abomination Vaults): in Dim Light or Darkness your shadow can work the tools
 * as if you were up to 5 feet away. Only a failed Dexterity check made that way spends the dawn use
 * (the tools fall and can't be used this way until the next dawn), so the attempt spends nothing while
 * the use is there (and is refused once it is gone), and the failure is an activity of its own that
 * spends it. DDB's parse spent the use on the attempt.
 */
export default class ShadowedThievesTools extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Shadow Manipulation",
      activationCondition: "In Dim Light or Darkness, while the tools still have their dawn use: disable a trap or pick a lock as if you were up to 5 feet away from your true location",
      data: {
        // spends nothing while the dawn use is there, and is refused (a cost of 1) once it is gone
        consumption: consumptionPatch({ targets: [itemUsesTarget("1 - min(1, @item.uses.value)")] }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Shadow Drops the Tools", {
        activationType: "special",
        condition: "You fail the Dexterity check while your shadow holds the tools: they fall to the ground and can't be used this way until the next dawn",
        charges: "1",
      }),
    ];
  }

}
