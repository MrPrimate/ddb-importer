import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemActivity } from "./_ItemActivities";
import { attackPatch, damagePatch, instantDuration } from "../data/ActivityShapes";

/**
 * Peregrine Spear (The Griffon's Saddlebag: Book Two): a +1 spear (DDB's). Once per dawn (DDB's use),
 * speaking its command word on a ranged attack sends it soaring at the target and back to your hand,
 * hit or miss; a hit deals an extra 1d4 piercing for every 5 feet it flew, up to 12d4 (Soaring Throw,
 * one die per scaling step). DDB's "Restriction:" attack is replaced.
 */
export default class PeregrineSpear extends WeaponProperties {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity("Soaring Throw", DDBEnricherData.ACTIVITY_TYPES.ATTACK, {
        activationType: "action",
        activationCondition: "A ranged attack with the spear, speaking its command word: it flies straight at the target and returns to your hand, hit or miss, so choose the One-Handed attack mode (Thrown takes the spear from your inventory). Scale it to one step for every 5 feet it flew (up to 12)",
        noConsumeTargets: false,
        addItemConsume: true,
        itemConsumeValue: "1",
        addConsumptionScalingMax: "12",
        data: {
          attack: attackPatch({ type: "ranged", classification: "weapon" }),
          damage: damagePatch({ includeBase: true, parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 4, types: ["piercing"] })] }),
          duration: instantDuration(),
        } as Partial<I5eActivity>,
        targetType: "creature",
        targetCount: "1",
      }, {
        generateAttack: true,
        generateDamage: true,
        includeBaseDamage: true,
        generateRange: false,
      }),
    ];
  }

}
