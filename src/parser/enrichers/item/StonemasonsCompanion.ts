import DDBEnricherData from "../data/DDBEnricherData";
import { itemCast, itemCheck } from "./_ItemActivities";

/**
 * Stonemason's Companion (The Griffon's Saddlebag: Book Two), mason's tools: +1 to ability checks made
 * with this set (Use the Tools, a mason's tools check carrying the bonus, in place of DDB's +1 to every
 * Strength check; an actor tool bonus would also cover any other set). Proficient with mason's
 * tools, a full workday carving 10 gp of fine stone makes a Small or smaller familiar, as find
 * familiar (Find Familiar, a cast in place of DDB's utility): an elemental, indistinguishable from a
 * statue while motionless, that crumbles to rubble at 0 hit points. Only one at a time.
 */
export default class StonemasonsCompanion extends DDBEnricherData {

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const check = itemCheck("Use the Tools", {
      ability: "",
      skill: "mason",
      dc: "",
      self: true,
      activationType: "special",
      condition: "An ability check you make using this set of mason's tools",
    });
    if (check.build) check.build.checkOverride = { ...check.build.checkOverride, bonus: "1" };
    return [check, itemCast("Find Familiar")];
  }

  // DDB's only change is the +1 to every Strength check
  override get clearAutoEffects(): boolean {
    return true;
  }

  override async cleanup(): Promise<void> {
    const activities = (this.data.system?.activities ?? {}) as Record<string, I5eActivity>;
    for (const activity of Object.values(activities)) {
      if (activity.type !== "cast") continue;
      foundry.utils.setProperty(activity, "activation", {
        type: "hour",
        value: 8,
        condition: "Requires proficiency with mason's tools: a full workday carving 10 gp worth of fine stone. The familiar is an elemental, indistinguishable from a stone statue while motionless, and crumbles into rubble at 0 hit points. You can't make another while it exists",
        override: true,
      });
    }
  }

}
