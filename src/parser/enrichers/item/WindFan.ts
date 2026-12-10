import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";
import { activityRoll } from "../data/ActivityShapes";

/**
 * Wind Fan: cast Gust of Wind (save DC 13) from it; each later use before the next dawn has a
 * cumulative 20 percent chance to fail and tear the fan. The official 2024 item's shape: 5 uses
 * that return at dawn, each cast spending one (the fifth later use is certain to fail). DDB's own
 * one-use utility becomes a free "Tear Check" (the official 1d5cs>@item.uses.spent, rolled before
 * the cast: no success means the fan tears), and the cast carries the fan's
 * DC. DDB attaches the spell to only one of its two 2024 records: the other's cast is the one read
 * from the description, and either cast is given the charge and the DC in cleanup.
 */
export default class WindFan extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Tear Check",
      noConsumeTargets: true,
      activationType: "special",
      activationCondition: "Before each use after the first until the next dawn: no success means the fan tears and does not work",
      data: {
        // the official item's check: a d5 over the uses spent so far is the cumulative 20 percent
        roll: activityRoll({ formula: "1d5cs>@item.uses.spent", name: "Tear Check" }),
      },
    };
  }

  override async cleanup(): Promise<void> {
    const activities = (this.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {};
    for (const activity of Object.values(activities)) {
      if (activity.type !== "cast" || !(activity.name ?? "").startsWith("Gust of Wind")) continue;
      foundry.utils.setProperty(activity, "consumption.targets", [
        { type: "itemUses", target: "", value: "1", scaling: { mode: "", formula: "" } },
      ]);
      foundry.utils.setProperty(activity, "spell.challenge", { save: "13", attack: null, override: true });
    }
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "5", [{ period: "dawn", type: "recoverAll" }]);
  }

}
