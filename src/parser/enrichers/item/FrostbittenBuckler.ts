import DDBEnricherData from "../data/DDBEnricherData";
import { itemHeal } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Frostbitten Buckler (The Griffon's Saddlebag: Book One): 3 charges back at dawn (DDB's). When a
 * creature you can see hits you with a melee attack roll, a Reaction and a charge deal 2d4 Cold damage
 * to it (Frostbite, DDB's damage roll); after the attack you gain Temporary Hit Points equal to the Cold
 * damage dealt (Frozen Ward, a temporary hit point roll with the damage entered as its situational bonus).
 */
export default class FrostbittenBuckler extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Frostbite",
      activationType: "reaction",
      activationCondition: "A creature you can see hits you with a melee attack roll",
      overrideActivation: true,
      noTemplate: true,
      overrideTarget: true,
      targetType: "creature",
      data: {
        range: { value: null, units: "spec", special: "The attacker", override: true },
        damage: { parts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 4, type: "cold" })] },
        duration: instantDuration(),
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemHeal("Frozen Ward", DDBEnricherData.basicDamagePart({ bonus: "0", types: ["temphp"] }), {
        condition: "After the attack you used Frostbite against: enter the Cold damage dealt as the situational bonus",
        selfTarget: true,
      }),
    ];
  }

}
