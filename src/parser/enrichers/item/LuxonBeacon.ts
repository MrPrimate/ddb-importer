import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Luxon Beacon (Explorer's Guide to Wildemount): a creature that touches it and concentrates for a
 * minute receives a Fragment of Possibility (8 hours or until used), once per dawn. The fragment
 * adds a d20 to an attack roll, ability check or saving throw, or to an attack roll made against the
 * creature; it is spent by hand. The Soul Snare is the DM's.
 */
export default class LuxonBeacon extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Fragment of Possibility",
      activationType: "minute",
      activationValue: 1,
      activationCondition: "Touch the beacon and concentrate for 1 minute; a creature can hold only one Fragment of Possibility",
      noTemplate: true,
      targetType: "creature",
      targetCount: 1,
      addItemConsume: true,
      data: {
        duration: activityDuration({ units: "hour", value: "8" }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Fragment of Possibility",
        options: {
          transfer: false,
          durationSeconds: 28800,
          description: "When you make an attack roll, an ability check or a saving throw, you can expend the fragment to roll an additional d20 and choose which d20 to use. Alternatively, when an attack roll is made against you, you can expend it to roll a d20 and choose between yours and the attacker's. Roll after Advantage or Disadvantage is applied. Delete this effect when you use it.",
        },
      },
    ];
  }

  // once per dawn as the item's use, which keeps DDB's spent count on a character's record
  override get override(): IDDBOverrideData {
    return itemUses(this, "1", [{ period: "dawn", type: "recoverAll", formula: "" }]);
  }

}
