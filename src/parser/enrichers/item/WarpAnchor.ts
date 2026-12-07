import DDBEnricherData from "../data/DDBEnricherData";
import { castFallbacks, dropCastFallbacks, itemActivityId, itemCastSpellName, setItemCastDetails, setItemCastManualUse } from "./_ItemActivities";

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
        duration: { value: "", units: "inst", special: "", override: true },
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const [fallback] = castFallbacks([{ spell: WarpAnchor.SPELL, condition: WarpAnchor.CONDITION }]);
    // a fallback stands in for the cast, its one use restored by hand
    fallback.overrides = {
      ...fallback.overrides,
      noConsumeTargets: false,
      addActivityConsume: true,
      data: { ...fallback.overrides?.data, uses: { spent: 0, max: "1", recovery: [] } },
    };
    return [fallback];
  }

  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true };
  }

  override async cleanup(): Promise<void> {
    setItemCastManualUse(this.data, [WarpAnchor.SPELL]);
    setItemCastDetails(this.data, {
      [WarpAnchor.SPELL]: {
        activation: { type: "action", value: 1, condition: WarpAnchor.CONDITION },
        range: { value: "", units: "self" },
        target: { affects: { type: "self", count: "", choice: false, special: "" }, template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" } },
      },
    });
    dropCastFallbacks(this, [WarpAnchor.SPELL]);
    this.rekeyTeleport();
  }

  /**
   * Gives whichever activity survives (the cast, or its fallback when the spell is missing) one
   * stable id, as a re-import restores a spent use by id or name and the two differ in both.
   */
  rekeyTeleport(): void {
    const activities = (this.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {};
    const entry = Object.entries(activities).find(([, activity]) =>
      (activity.type === "cast" && itemCastSpellName(activity) === WarpAnchor.SPELL) || activity.name === `Cast ${WarpAnchor.SPELL}`,
    );
    if (!entry) return;
    const [id, activity] = entry;
    const stable = itemActivityId("Warp Anchor Teleport");
    delete activities[id];
    activities[stable] = { ...activity, _id: stable };
  }

}
