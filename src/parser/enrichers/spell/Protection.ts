import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, targetPatch } from "../data/ActivityShapes";

/**
 * Each willing target (one more per slot level above 2nd) gets the Warding Sigil marker. Just
 * before it next takes damage other than psychic, the slot-free Ward Triggers gives it resistance
 * to every damage type but psychic, the triggering damage included, until the end of its next turn,
 * and the sigil is gone.
 */
export default class Protection extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        sort: 1,
        target: targetPatch({ type: "willing", count: "@item.level - 1", choice: false, special: "", override: true }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Ward Triggers",
        type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "Immediately before the target next takes damage other than psychic",
        }),
        build: { generateDamage: false },
        overrides: { data: { sort: 2, flags: { ddbimporter: { joinConcentration: true } } } },
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Protection: Warding Sigil",
        activityMatch: "Cast",
        options: {
          // the spell's own duration, not the turn edge in the spell text
          expiry: null,
          description: "Immediately before you next take damage other than psychic, the ward triggers: you have resistance to all damage except psychic until the end of your next turn, including the triggering damage. The sigil then disappears and the spell ends on you.",
        },
      },
      {
        name: "Protection: Warded",
        activityMatch: "Ward Triggers",
        options: {
          expiry: "targetEnd",
          description: "You have resistance to all damage except psychic until the end of your next turn. Remove the Warding Sigil.",
        },
        changes: DDBEnricherData.allDamageTypes(["psychic"]).map((type) => DDBEnricherData.ChangeHelper.damageResistanceChange(type)),
      },
    ];
  }

}
