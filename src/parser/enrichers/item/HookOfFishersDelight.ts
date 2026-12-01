import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, itemFeature, itemProperty, itemUses } from "./_ItemActivities";

/**
 * Hook of Fisher's Delight (Icewind Dale: Rime of the Frostmaiden): immersed on a fishing line, the
 * hook rolls a d6 at the end of each uninterrupted hour, and on a 6 conjures a magic fish, once per
 * dawn; a d20 sets its kind. The parser read the yellow fish's DC 15 save as the item's only
 * activity, spending the daily use. Here the conjuring spends the use, the hourly roll is free, and
 * the yellow fish's throw and the gold fish's temporary hit points are their own activities. The
 * green fish (a meal) and the blue fish (a singing quipper that follows you) stay in the description.
 */
export default class HookOfFishersDelight extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get clearAutoStatusEffect(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Conjure Fish",
      type: "utility",
      activationType: "special",
      activationCondition: "A 6 on the hourly roll: a fish appears on the hook; roll for its kind",
      addItemConsume: true,
      noTemplate: true,
      targetSelf: true,
      rangeSelf: true,
      data: {
        duration: { value: "", units: "inst", special: "", override: true },
        roll: { prompt: false, visible: true, formula: "1d20", name: "Fish" },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Hourly Roll", {
        condition: "At the end of each uninterrupted hour the hook is immersed in at least a 10-foot cube of water; on a 6 a fish appears",
        roll: { formula: "1d6", name: "Bite" },
      }),
      itemProperty("Throw Yellow Fish", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["str"], formula: "15" },
        activationType: "action",
        condition: "The yellow fish (11-14), once removed from the hook: thrown at a creature you can see, it then disappears",
        range: { value: "120", units: "ft" },
        data: { duration: { value: "", units: "inst", special: "", override: true } },
      }),
      itemActivity("Eat Gold Fish", DDBEnricherData.ACTIVITY_TYPES.HEAL, {
        activationType: "action",
        activationCondition: "The gold fish (19-20), eaten within 24 hours of being caught: a day's nourishment",
        targetType: "creature",
        targetCount: 1,
        data: {
          healing: DDBEnricherData.basicDamagePart({ number: 2, denomination: 10, types: ["temphp"] }),
          range: { value: null, units: "touch", special: "", override: true },
          duration: { value: "", units: "inst", special: "", override: true },
        },
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1", [{ period: "dawn", type: "recoverAll", formula: "" }]);
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Hook of Fisher's Delight: Prone",
        statuses: ["Prone"],
        activityMatch: "Throw Yellow Fish",
        options: { transfer: false },
      },
    ];
  }

}
