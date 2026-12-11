import DDBEnricherData from "../data/DDBEnricherData";
import { hitPointMaximumLoss, selfNecrotic } from "./_Contamination";
import { activityDuration, activityRoll, consumptionPatch } from "../data/ActivityShapes";

/**
 * Aqua Delerium (Dungeons of Drakkenheim): drinking it rolls 1d6 for the combined level of spell
 * slots regained (none above 5th; regained by hand), and for an hour each spell of 1st level or
 * higher risks an arcane anomaly on a d20 roll of 1 (text). A second dose before a long rest deals
 * 1d12 necrotic per spell level regained, lowering the Hit Point maximum by as much; a creature
 * without spell slots instead takes 3d6 necrotic and a level of contamination (tracked by hand).
 * Drinking takes an action under the 2014 rules and a bonus action in the 2024 Monsters of
 * Drakkenheim printing, as other potions do.
 */
export default class AquaDelerium extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Drink",
      activationType: this.is2014 ? "action" : "bonus",
      activationCondition: "Regain expended spell slots with a combined level up to the roll, none higher than 5th; for 1 hour, a d20 roll of 1 on casting a spell of 1st level or higher triggers an arcane anomaly",
      targetSelf: true,
      rangeSelf: true,
      noTemplate: true,
      removeDamageParts: true,
      data: {
        roll: activityRoll({ formula: "1d6", name: "Spell Slot Levels" }),
        duration: activityDuration({ units: "hour", value: "1" }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      selfNecrotic(
        "Second Dose",
        DDBEnricherData.basicDamagePart({ number: 1, denomination: 12, types: ["necrotic"], scalingMode: "whole", scalingNumber: 1 }),
        "When more than one dose is drunk before finishing a long rest: scale to the number of spell levels regained",
        { data: { consumption: consumptionPatch({ targets: [], scaling: "6" }) } },
      ),
      hitPointMaximumLoss("After taking the Second Dose damage"),
      selfNecrotic(
        "Drink (No Spell Slots)",
        DDBEnricherData.basicDamagePart({ number: 3, denomination: 6, types: ["necrotic"] }),
        "A creature that can't cast spells using spell slots drinks it and also gains one level of contamination",
        { activationType: this.is2014 ? "action" : "bonus", noConsumeTargets: false, addItemConsume: true, itemConsumeValue: "1" },
        { unpreventable: false },
      ),
    ];
  }

  override get override(): IDDBOverrideData {
    return { spendOwnQuantity: true };
  }

}
