import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Rostungr Armor (Northlands Worldbook), the root and each "Rostungr <armor>" record. DDB's +1 AC and
 * once-per-dawn use stand. As a Bonus Action the armor envelops you for 1 minute: you grow flippers and
 * blubber, your walking Speed is halved, and you have a Swim Speed of 30 feet and Resistance to
 * Bludgeoning damage (Envelop, applying Rostungr: Blubber).
 */
export default class RostungrArmor extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Envelop",
      activationType: "bonus",
      activationCondition: "",
      overrideActivation: true,
      targetSelf: true,
      rangeSelf: true,
      noTemplate: true,
      addItemConsume: true,
      data: { duration: activityDuration({ units: "minute", value: "1" }) },
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [{
      name: "Rostungr: Blubber",
      changes: [
        helper.multiplyChange("0.5", 30, "system.attributes.movement.speeds.walk"),
        helper.upgradeChange("30", 20, "system.attributes.movement.speeds.swim"),
        helper.damageResistanceChange("bludgeoning"),
      ],
      options: {
        transfer: false,
        description: "Flippers and a thick layer of blubber: your Speed is halved, you have a Swim Speed of 30 feet, and you have Resistance to Bludgeoning damage.",
      },
    }];
  }

}
