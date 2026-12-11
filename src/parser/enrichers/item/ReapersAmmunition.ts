import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";
import { instantDuration, specialRange, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Reaper's Ammunition (Valda's Spire of Secrets: Player Pack 2): a creature that takes damage from it
 * dies, and the ammunition becomes nonmagical: one use. It stays a trinket: DDB names no ammunition
 * type, which dnd5e needs to match ammunition to a weapon, so it is fired by hand.
 */
export default class ReapersAmmunition extends DDBEnricherData {

  static REAP = "Reap";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: ReapersAmmunition.REAP,
      activationType: "special",
      activationCondition: "When a creature takes damage from this ammunition, it dies. The ammunition then becomes nonmagical",
      overrideActivation: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      data: {
        range: specialRange("The creature the ammunition damages"),
        duration: instantDuration(),
        target: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          special: "",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", units: "ft" }),
          override: true,
        }),
      },
    };
  }

  // one piece's magic, spent when it kills; the piece stays as nonmagical ammunition
  override get override(): IDDBOverrideData {
    return itemUses(this, "1");
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Reaper's Ammunition: Reaped",
        activityMatch: ReapersAmmunition.REAP,
        statuses: ["Dead"],
        options: { transfer: false, durationSeconds: null, expiry: null, description: "Slain by Reaper's Ammunition." },
      },
    ];
  }

}
