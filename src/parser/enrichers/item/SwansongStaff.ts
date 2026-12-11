import SRDSummonItem from "./SRDSummonItem";
import { limitedUses } from "../data/ActivityShapes";

/**
 * Swansong Staff (One-Shot Wonders: Holiday Adventure Pack): +1 (DDB's). Once a day, when its wielder
 * is reduced to 0 Hit Points, the staff animates with an Animated Broom's statistics to protect them,
 * acting on the wielder's initiative: the SRD summon table's entry beside the attack, which this
 * extends with the trigger and the daily use.
 */
export default class SwansongStaff extends SRDSummonItem {

  override get additionalActivities(): IDDBAdditionalActivity[] | null {
    return (super.additionalActivities ?? []).map((activity) => foundry.utils.mergeObject(activity, {
      build: {
        activationOverride: {
          type: "special",
          value: null,
          condition: "When the wielder is reduced to 0 Hit Points: it acts on the wielder's initiative, and becomes inanimate if reduced to 0 Hit Points or when the wielder regains consciousness",
        },
      },
      overrides: {
        addActivityConsume: true,
        data: { uses: limitedUses({ max: "1", period: "day" }) },
      },
    }, { inplace: false }) as IDDBAdditionalActivity);
  }

}
