import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Talarith (Spelljammer: Adventures in Space), a reigar's jewelry: while the reigar wears it, any
 * weapon it wields deals an extra 1d6 force on a hit (a disabled damage rule bonus on weapon attacks), and as
 * an action it summons a duplicate of itself, a Construct that obeys it, for an hour (once per short
 * or long rest, the item's use; the duplicate uses the reigar's statistics, not built). The parse
 * made a damage activity.
 */
export default class Talarith extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
      name: "Summon Duplicate",
      activationType: "action",
      activationCondition: "Only the reigar who made it: a Construct duplicate with your statistics, obeying you, until it drops to 0 hit points",
      addItemConsume: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: activityDuration({ units: "hour", value: "1" }),
      },
    };
  }

  /** DDB's live record has the short rest use (the capture none); the summon spends it, kept across a re-import. */
  override get override(): IDDBOverrideData {
    return itemUses(this, "1", [{ period: "sr", type: "recoverAll", formula: "" }]);
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [{
      name: "Talarith",
      // only its reigar creator gains it; a GM enables it for one
      options: {
        transfer: true,
        disabled: true,
        durationSeconds: null,
        expiry: null,
        description: "While a reigar wears the talarith, any weapon it wields deals an extra 1d6 force damage on a hit. Enable this effect only for the reigar who made it.",
      },
      // a rule bonus gated on weapon attacks: the actor's mwak bonus would also reach unarmed strikes
      changes: [helper.ruleBonusChange("damage", "1d6[force]", { conditions: helper.WEAPON_ATTACK_FILTER })],
    }];
  }

}
