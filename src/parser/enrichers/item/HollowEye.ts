import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";

/**
 * Hollow Eye (Northlands Worldbook): once per dawn, spend one of your Hit Dice to cast Arcane Eye or
 * Divination. DDB gave each spell a use of its own; here they share the item's dawn use, and each
 * also spends your smallest Hit Die (pick another by hand).
 */
export default class HollowEye extends DDBEnricherData {

  override get override(): IDDBOverrideData {
    return itemUses(this, "1", [{ period: "dawn", type: "recoverAll", formula: "" }]);
  }

  override async cleanup(): Promise<void> {
    for (const activity of Object.values(this.data.system.activities ?? {}) as I5eActivity[]) {
      if (activity.type !== "cast") continue;
      activity.uses = { spent: 0, max: "", recovery: [] };
      foundry.utils.setProperty(activity, "activation", {
        type: "action",
        value: 1,
        condition: "Drip a little of your blood into the eye: spend one of your Hit Dice",
        override: true,
      });
      foundry.utils.setProperty(activity, "consumption.targets", [
        { type: "itemUses", target: "", value: "1", scaling: { mode: "", formula: "" } },
        { type: "hitDice", target: "smallest", value: "1", scaling: { mode: "", formula: "" } },
      ]);
    }
  }

}
