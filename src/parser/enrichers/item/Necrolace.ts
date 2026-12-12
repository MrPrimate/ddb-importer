import DDBEnricherData from "../data/DDBEnricherData";
import IgnoreDamageReduction from "./IgnoreDamageReduction";
import { itemFeature, itemHeal } from "./_ItemActivities";
import { damagePatch, feetRange, instantDuration } from "../data/ActivityShapes";

/**
 * Necrolace (The Griffon's Saddlebag: Book One): up to 3 charges, gaining 1 when you reduce a Small or
 * larger enemy to 0 Hit Points (Absorb Life Energy). A Bonus Action and any number of charges deal you
 * 1d8 Necrotic damage per charge, ignoring Resistance and Immunity (Death into Life, with the shared
 * damage rule), and another creature you can see within 30 feet regains twice that (Life from Death,
 * the amount entered as the situational bonus).
 */
export default class Necrolace extends IgnoreDamageReduction {

  override get activity(): IDDBActivityData {
    return {
      name: "Death into Life",
      activationType: "bonus",
      activationCondition: "Expend 1 or more charges. If this damage reduces you to 0 Hit Points you are Unconscious but Stable, and the target of Life from Death regains twice the Hit Points you had left instead",
      overrideActivation: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      overrideTarget: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      addScalingMode: "amount",
      addScalingFormula: "1",
      addConsumptionScalingMax: "3",
      data: {
        damage: damagePatch({
          parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 8, type: "necrotic", scalingMode: "whole", scalingNumber: 1 })],
        }),
        duration: instantDuration(),
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemHeal("Life from Death", DDBEnricherData.basicDamagePart({ customFormula: "0", types: ["healing"] }), {
        activationType: "special",
        condition: "After Death into Life: another creature you can see regains twice the Necrotic damage you took, entered as the situational bonus",
        range: feetRange("30"),
        data: { duration: instantDuration() },
      }),
      itemFeature("Absorb Life Energy", {
        condition: "You reduce a Small or larger enemy to 0 Hit Points: the necklace glows and gains 1 charge, up to 3",
        charges: "-1",
      }),
    ];
  }

}
