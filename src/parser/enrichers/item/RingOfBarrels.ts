import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";
import { activitySave, feetRange, instantDuration, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Ring of Barrels (Valda's Spire of Secrets: Player Pack): 6 charges, regaining 1d6 at dawn. A Magic
 * action spends 1 to 3 charges for that many empty barrels within 5 feet (AC 15, 20 HP, half cover).
 * A Medium or smaller creature in a barrel's space makes a DC 13 Dexterity save (Advantage unless its
 * Speed is 0) or is trapped: Restrained if Medium, Total Cover if smaller, until it bursts free with a
 * DC 20 Strength (Athletics) check as an action (the parsed Escape Check). One effect per size.
 */
export default class RingOfBarrels extends DDBEnricherData {

  static SUMMON = "Summon Barrels";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: RingOfBarrels.SUMMON,
      activationType: "action",
      activationCondition: "Expend 1 to 3 charges: that many empty barrels appear in spaces within 5 feet of you. A Medium or smaller creature in a barrel's space makes this save, with Advantage unless its Speed is 0, or is trapped inside",
      overrideActivation: true,
      // the parsed Escape Check keeps its own shape
      primaryOnly: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      addScalingMode: "amount",
      addScalingFormula: "1",
      addConsumptionScalingMax: "3",
      data: {
        save: activitySave({ ability: ["dex"], dc: "13" }),
        range: feetRange("5"),
        duration: instantDuration(),
        target: targetPatch({
          type: "creature",
          count: "",
          choice: false,
          special: "Each Medium or smaller creature in a space where a barrel appears",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", units: "ft" }),
          override: true,
        }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Ring of Barrels: Trapped in a Barrel (Medium)",
        activityMatch: RingOfBarrels.SUMMON,
        statuses: ["Restrained"],
        options: {
          transfer: false,
          durationSeconds: null,
          expiry: null,
          description: "Trapped in a barrel and Restrained. Bursting free takes an action and a DC 20 Strength (Athletics) check.",
        },
      },
      {
        name: "Ring of Barrels: Trapped in a Barrel (Small or smaller)",
        activityMatch: RingOfBarrels.SUMMON,
        options: {
          transfer: false,
          durationSeconds: null,
          expiry: null,
          description: "Trapped in a barrel, with Total Cover from effects outside it. Bursting free takes an action and a DC 20 Strength (Athletics) check.",
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "6", [{ period: "dawn", type: "formula", formula: "1d6" }]);
  }

}
