import DDBEnricherData from "../data/DDBEnricherData";
import { repeatSave, slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, damagePatch, targetPatch } from "../data/ActivityShapes";

/**
 * DDB made this a Constitution save with damage on the cast. There is no save on the cast: the
 * target is infected. Once per turn, a weapon hit against it deals 4d6 Necrotic more (Parasite
 * Damage, 1d6 more per slot level above 4th, and an AC5e damage bonus the attacker gets from the
 * infected target), the attacker regains that many Hit Points (Attacker Healing: it rolls 0, enter
 * the damage as the situational bonus), and the target then saves to end the spell (Repeat Save).
 */
export default class BloodWorm extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        sort: 1,
        target: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          special: "A creature you can see",
          override: true,
        }),
      },
    };
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Parasite Damage",
        type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "Once per turn, a creature hits the infected target with a weapon attack",
        }),
        build: {
          noeffect: true,
          generateDamage: true,
          damageParts: [
            DDBEnricherData.basicDamagePart({ number: 4, denomination: 6, type: "necrotic", scalingMode: "whole", scalingNumber: 1 }),
          ],
        },
        // extra dice of the weapon hit, so they double on a Critical Hit
        overrides: { data: { sort: 2, damage: damagePatch({ critical: true }) } },
      }),
      slotFreeActivity({
        name: "Attacker Healing",
        type: DDBEnricherData.ACTIVITY_TYPES.HEAL,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "The attacker regains the Parasite Damage dealt (enter it as the situational bonus)",
        }),
        build: {
          noeffect: true,
          generateHealing: true,
          healingPart: DDBEnricherData.basicDamagePart({ customFormula: "0", types: ["healing"], scalingMode: "none" }),
        },
        overrides: { data: { sort: 3 } },
      }),
      repeatSave("con", "Each time the infected target takes the Parasite Damage; a success ends the spell"),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Blood Worm: Infected",
        activityMatch: "Cast",
        options: {
          description: "Once per turn, when a creature hits you with a weapon attack, the attack deals an extra 4d6 Necrotic damage (1d6 more per slot level above 4th) and the attacker regains Hit Points equal to that damage. Each time you take this damage, make a Constitution save, ending the spell on a success.",
        },
        ac5eChanges: [
          // spellLevel reads the effect's own cast level (flags.dnd5e.spellLevel)
          DDBEnricherData.ChangeHelper.ac5eChange(
            "bonus=(spellLevel)d6[necrotic]; oncePerTurn; (actionType.mwak || actionType.rwak)",
            20,
            "flags.automated-conditions-5e.grants.damage.bonus",
          ),
        ],
      },
    ];
  }

}
