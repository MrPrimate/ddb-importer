import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemUses } from "./_ItemActivities";
import { activityRoll, feetRange } from "../data/ActivityShapes";

/**
 * Amulet of the Sentinel (The Griffon's Saddlebag: Book Two): 8 charges, regaining 1d6 + 2 at dawn,
 * for three reactions: Alertness (1 charge, add your proficiency bonus to your initiative roll),
 * Protection (2 charges, a critical hit on a creature you can see within 30 feet becomes a normal
 * hit) and Vigilance (2 charges, plus 1 per extra creature, Advantage on a save for creatures you can
 * see within 30 feet, chosen after the roll). The parsed single reaction is replaced.
 */
export default class AmuletOfTheSentinel extends DDBEnricherData {

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const vigilance = itemFeature("Vigilance", {
      activationType: "reaction",
      charges: "2",
      range: feetRange("30"),
      targetCreature: true,
      condition: "One or more creatures you can see within 30 feet are forced to make a saving throw: one affected creature has Advantage, plus one more for each additional charge (choose after the roll, before the result)",
    });
    vigilance.overrides = { ...vigilance.overrides, addScalingMode: "amount", addScalingFormula: "1", addConsumptionScalingMax: "7" };
    return [
      itemFeature("Alertness", {
        activationType: "reaction",
        charges: "1",
        condition: "When you roll for initiative: add your proficiency bonus to the roll",
        roll: activityRoll({ formula: "@prof", name: "Initiative Bonus" }),
      }),
      itemFeature("Protection", {
        activationType: "reaction",
        charges: "2",
        range: feetRange("30"),
        targetCreature: true,
        condition: "A creature you can see within 30 feet suffers a critical hit: it becomes a normal hit, and any effects triggered by the critical hit are canceled",
      }),
      vigilance,
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "8", [{ period: "dawn", type: "formula", formula: "1d6 + 2" }]);
  }

}
