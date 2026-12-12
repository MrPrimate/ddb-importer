import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, itemUses, removeItemCasts, removeItemSpellListEntries } from "./_ItemActivities";
import { actionActivation, activitySave, damagePatch, feetRange, instantDuration, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Combined Mirror Shards (Tales from the Shadows): the five shards held together cast sacred flame
 * three times a day as an 11th-level caster (3d8 radiant), or instead one robust sacred flame a day
 * for the maximum 24 damage, which a target vulnerable to radiant damage saves against with
 * Disadvantage. Both are save activities rather than casts, as a cast would scale the cantrip by the
 * user's level, not the shards' fixed 11th; anyone can use them, so the save DC is the user's spell
 * save DC as dnd5e works it out. A shard's compulsion (DC 11 Wisdom) is the parsed save, kept.
 */
export default class CombinedMirrorShards extends DDBEnricherData {

  static FLAME = "Sacred Flame (11th-Level Caster)";
  static ROBUST = "Robust Sacred Flame";

  override get activity(): IDDBActivityData {
    return {
      name: "Shard's Compulsion",
      activationType: "special",
      activationCondition: "A PC tries to damage a shard, take it from the forest, or otherwise act against its goal",
      overrideActivation: true,
      noConsumeTargets: true,
      targetSelf: true,
      rangeSelf: true,
    };
  }

  static flame(name: string, damage: { number?: number; denomination?: number; customFormula?: string }, charges: string, condition: string): IDDBAdditionalActivity {
    return itemActivity(name, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
      addItemConsume: true,
      itemConsumeValue: charges,
      noConsumeTargets: false,
      data: {
        save: activitySave({ ability: ["dex"], calculation: "spellcasting" }),
        damage: damagePatch({
          onSave: "none",
          parts: [DDBEnricherData.basicDamagePart({ ...damage, types: ["radiant"] })],
        }),
        duration: instantDuration(),
      },
    }, {
      activationOverride: actionActivation(condition),
      rangeOverride: feetRange("60"),
      targetOverride: targetPatch({
        type: "creature",
        count: "1",
        choice: false,
        template: templatePatch(),
        override: true,
      }),
    });
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      CombinedMirrorShards.flame(CombinedMirrorShards.FLAME, { number: 3, denomination: 8 }, "1",
        "All five shards held together; a creature in sight that gains no benefit from cover"),
      // "instead of the above": the day's one robust flame spends the whole daily pool
      CombinedMirrorShards.flame(CombinedMirrorShards.ROBUST, { customFormula: "24" }, "3",
        "Instead of the three daily castings; a target vulnerable to radiant damage makes the save with Disadvantage"),
    ];
  }

  // the save activities are the shards' sacred flame; a cast, read from the description or shipped by
  // DDB, would be a free third copy
  override get noDescriptionSpells(): boolean {
    return true;
  }

  override async cleanup(): Promise<void> {
    removeItemCasts(this.data, ["Sacred Flame"]);
    removeItemSpellListEntries(this, ["Sacred Flame"]);
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "3", [{ period: "day", type: "recoverAll", formula: "" }]);
  }

}
