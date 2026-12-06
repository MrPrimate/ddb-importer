import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, itemHeal } from "./_ItemActivities";

/**
 * Fangs of Guile (Humblewood Tales): DDB's Advantage on Deception, Insight and Persuasion and 3 charges
 * (1d3 at dusk). An action and 1 to 3 charges make a spectral maw bite a creature within 5 feet: an
 * attack at +7, 3d6 piercing per charge on a hit (DDB's parse rolled 3d6 with no attack), and you gain
 * Temporary Hit Points equal to the damage, entered as the heal's situational bonus. The d6 for the
 * necklace losing its magic when it has no charges at dusk is Dusk's roll.
 */
export default class FangsOfGuile extends DDBEnricherData {

  static BITE = "Spectral Maw";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.ATTACK;
  }

  override get activity(): IDDBActivityData {
    return {
      name: FangsOfGuile.BITE,
      activationType: "action",
      activationCondition: "Spend 1 to 3 charges: a large red spectral maw bites a creature you can see within 5 feet of you",
      overrideActivation: true,
      flatAttack: "7",
      addItemConsume: true,
      itemConsumeValue: "1",
      addScalingMode: "amount",
      addScalingFormula: "1",
      addConsumptionScalingMax: "3",
      targetType: "creature",
      targetCount: 1,
      noTemplate: true,
      data: {
        attack: { ability: "none", type: { value: "melee", classification: "weapon" } },
        // attacks skip the default attunement gate, but this one is all magic
        visibility: { requireMagic: true },
        range: { value: "5", units: "ft", special: "", override: true },
        duration: { value: "", units: "inst", special: "", override: true },
        damage: { includeBase: false, parts: [DDBEnricherData.basicDamagePart({ number: 3, denomination: 6, types: ["piercing"], scalingNumber: 3 })] },
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemHeal(`${FangsOfGuile.BITE}: Temporary Hit Points`, DDBEnricherData.basicDamagePart({ bonus: "0", types: ["temphp"] }), {
        condition: "The maw hits: enter the damage dealt as the situational bonus",
        selfTarget: true,
      }),
      itemActivity("Dusk", DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        data: {
          roll: { prompt: false, visible: true, formula: "1d6", name: "No Charges at Dusk" },
          duration: { value: "", units: "inst", special: "", override: true },
        },
      }, {
        activationOverride: { type: "special", value: null, condition: "The necklace has no charges at dusk: on a 1 the fangs yellow and dull, and it loses its magic forever" },
      }),
    ];
  }

}
