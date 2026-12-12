import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";
import { activityDuration, activityTemplate, feetRange, targetPatch } from "../data/ActivityShapes";

/**
 * Overseer's Spade (The Griffon's Saddlebag: Book Two): an action and a touch within 5 feet excavate
 * up to eight contiguous 5-foot cubes of loose, nonmagical earth over 1 minute, out of eight cubes a
 * day (a pool of 8 that each cube spends, chosen by scaling the use). DDB's utility had a 5-foot
 * radius and no pool.
 */
export default class OverseersSpade extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Excavate",
      activationType: "action",
      activationCondition: "Touch the tip of the shovel to loose earth within 5 feet and speak its command word. Place the cubes contiguously, starting where you touched, when you use it (a template placed later from the chat card is a single cube). Dirt and stone removed are destroyed, leaving loose metals and gemstones behind",
      addItemConsume: true,
      addScalingMode: "amount",
      addConsumptionScalingMax: "min(8, @item.uses.value)",
      data: {
        range: feetRange("5"),
        target: targetPatch({
          override: true,
          count: "",
          type: "",
          choice: false,
          special: "",
          // one cube per scaling step, the uses it spends
          template: activityTemplate({ count: "@scaling", contiguous: true, type: "cube", size: "5" }),
        }),
        duration: activityDuration({ units: "minute", value: "1", special: "The excavation takes effect after 1 minute" }),
      },
    };
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "8", [{ period: "day", type: "recoverAll" }]);
  }

}
