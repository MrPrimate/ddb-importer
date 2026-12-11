import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivityId, itemCastSpellName, setItemCastDetails, setItemCastManualUse } from "./_ItemActivities";
import { actionActivation, activityRange, instantDuration, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Warp Anchor (The Griffon's Saddlebag: Book Two): the rod's first command word splits it into two
 * batons or recombines them (an action, Split or Recombine, in place of DDB's 5-foot area and 12
 * hours). Holding one baton, the second casts teleport on you alone, to within 5 feet of the other
 * baton on any plane; it can't again until the batons spend 12 hours recombined, a period dnd5e
 * lacks, so the cast has one use restored by hand, kept across a re-import (also when the spell
 * later appears in, or leaves, the compendium).
 */
export default class WarpAnchor extends DDBEnricherData {

  static SPELL = "Teleport";

  static CONDITION = "Holding one of the split batons, speak the second command word: teleport only yourself to an unoccupied space within 5 feet of the other baton, even on another plane. Restore the use once the batons have spent 12 hours recombined";

  override get activity(): IDDBActivityData {
    return {
      name: "Split or Recombine",
      activationType: "action",
      activationCondition: "Holding the rod or its batons, speak the first command word",
      noConsumeTargets: true,
      noTemplate: true,
      targetType: "self",
      rangeSelf: true,
      data: {
        duration: instantDuration(),
      } as Partial<I5eActivity>,
    };
  }

  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true };
  }

  override async cleanup(): Promise<void> {
    setItemCastManualUse(this.data, [WarpAnchor.SPELL]);
    setItemCastDetails(this.data, {
      [WarpAnchor.SPELL]: {
        activation: actionActivation(WarpAnchor.CONDITION),
        range: activityRange({ units: "self", value: "" }),
        target: targetPatch({
          type: "self",
          count: "",
          choice: false,
          special: "",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" }),
        }),
      },
    });
    this.rekeyTeleport();
  }

  /**
   * Gives the cast one stable id, which the item parse's stand-in for a missing spell keeps, as a
   * re-import restores a spent use by id or name and the two differ in both.
   */
  rekeyTeleport(): void {
    const activities = (this.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {};
    const entry = Object.entries(activities).find(([, activity]) => activity.type === "cast" && itemCastSpellName(activity) === WarpAnchor.SPELL);
    if (!entry) return;
    const [id, activity] = entry;
    const stable = itemActivityId("Warp Anchor Teleport");
    delete activities[id];
    activities[stable] = { ...activity, _id: stable };
  }
}
