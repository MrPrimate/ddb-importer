import DDBEnricherData from "../data/DDBEnricherData";
import { activityRange, damagePatch, instantDuration, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Fire Dervish Cloak (The Griffon's Saddlebag: Book One): 5 charges back at dawn (DDB's). Once on each
 * of your turns, spending 1 to 3 charges and as much Speed (10 feet each) spins a fiery cyclone: each
 * creature within 5 feet makes a DC 15 Dexterity save, taking 1d8 Fire damage per charge on a failure
 * and making no Opportunity Attacks against you that turn (Fiery Spin, scaled by the charges spent).
 */
export default class FireDervishCloak extends DDBEnricherData {

  static SPIN = "Fiery Spin";

  override get activity(): IDDBActivityData {
    return {
      name: FireDervishCloak.SPIN,
      activationType: "special",
      activationCondition: "Once on each of your turns, spend 1, 2 or 3 charges and reduce your Speed by 10, 20 or 30 feet until the end of the turn to spin in place",
      overrideActivation: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      addScalingMode: "amount",
      addScalingFormula: "1",
      addConsumptionScalingMax: "3",
      data: {
        range: activityRange({ units: "self", value: "" }),
        target: targetPatch({
          type: "creature",
          count: "",
          choice: false,
          special: "Each creature within 5 feet of you",
          template: templatePatch({ count: "1", contiguous: false, type: "radius", size: "5", units: "ft" }),
          override: true,
        }),
        damage: damagePatch({
          onSave: "none",
          parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 8, type: "fire", scalingMode: "whole", scalingNumber: 1 })],
        }),
        duration: instantDuration(),
      } as Partial<I5eActivity>,
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Fire Dervish Cloak: No Opportunity Attacks",
      activityMatch: FireDervishCloak.SPIN,
      options: {
        transfer: false,
        expiry: "turnEnd",
        durationSeconds: 6,
        description: "Can't make Opportunity Attacks against the cloak's wearer until the end of the turn.",
      },
    }];
  }

}
