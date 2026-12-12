import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { selfRange, selfTarget } from "../../data/ActivityShapes";

/**
 * Fuel for the Fire: burning plant life heals the aspect 1d4 hit points per 5-foot square it
 * consumes. The parser read "17 or more damage" as damage, so the activity is a self heal of 1d4,
 * rolled once per square. Recharging Magma Throw on 17 or more is by hand.
 */
export default class FuelForTheFire extends _MonsterFeatureSupport {

  override get type(): IDDBActivityType {
    return "heal";
  }

  override get activity(): IDDBActivityData {
    return {
      activationType: "special",
      activationCondition: "Starts its turn in plant life that provides cover: once per 5-foot square burned",
      data: {
        healing: this.damage("1d4", "healing"),
        range: selfRange(),
        target: selfTarget(),
      },
    };
  }

}
