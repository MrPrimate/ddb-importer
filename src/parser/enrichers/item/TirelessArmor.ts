import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";

/**
 * Tireless Armor (Northlands Worldbook), the root and each "Tireless <armor>" record (not the
 * Tireless Rower). DDB's 3 charges (1d3 at dawn) stand. Each time you would gain a level of
 * Exhaustion you can spend a charge to negate it: Negate Exhaustion spends the charge and lowers your
 * Exhaustion by one, used once the level is gained. While the armor has a charge you can't take
 * penalties to your Speed, which is by hand.
 */
export default class TirelessArmor extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const negate = itemFeature("Negate Exhaustion", {
      condition: "You would gain a level of Exhaustion: use this once it is gained to remove it again. While the armor has at least 1 charge, you can't take penalties to your Speed",
      charges: "1",
    });
    foundry.utils.setProperty(negate, "overrides.additionalConsumptionTargets", [
      { type: "attribute", target: "attributes.exhaustion", value: "1", scaling: { mode: "", formula: "" } },
    ]);
    foundry.utils.setProperty(negate, "overrides.data.visibility", { requireMagic: true });
    return [negate];
  }

}
