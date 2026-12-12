import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemActivity, itemProperty, offMidiHitPath } from "./_ItemActivities";
import { attackPatch, damagePatch, instantDuration, limitedUses, specialActivation, specialRange } from "../data/ActivityShapes";

/**
 * Timber (The Griffon's Saddlebag: Book One): a handaxe whose bonus to attack and damage rolls equals its
 * charges (the item uses, up to 3, starting empty, added to the attack bonus and the damage). A hit gains
 * a charge (Gain a Charge); the third explodes, emptying it for an extra 3d6 Force, or 6d6 against a
 * target made of wood, and a 10-foot push on a target no more than one size larger (Explode and Explode:
 * Wooden Target, in place of DDB's Restriction attacks). The charges last 1 minute and are lost on a miss,
 * an attack on another target or with another weapon (Lose the Charges).
 */
export default class Timber extends WeaponProperties {

  override get activity(): IDDBActivityData {
    return {
      primaryOnly: true,
      data: {
        attack: attackPatch({ bonus: "@item.uses.value" }),
        damage: damagePatch({ includeBase: true, parts: [] }),
      } as Partial<I5eActivity>,
    };
  }

  static explode(name: string, dice: number, condition: string): IDDBAdditionalActivity {
    return offMidiHitPath(itemProperty(name, DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
      condition: `Timber gains its third charge and explodes, losing all its charges: ${condition}. If the target is no more than one size larger than you, you can push it up to 10 feet away`,
      damageParts: [DDBEnricherData.basicDamagePart({ number: dice, denomination: 6, types: ["force"] })],
      // exactly the three charges: a spend of what remains would let it explode at any count
      charges: "3",
      range: specialRange("The target hit"),
      noeffect: true,
      data: { duration: instantDuration() },
    }));
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    const reset = (name: string, value: string, condition: string) => offMidiHitPath(itemActivity(name, DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
      addItemConsume: true,
      itemConsumeValue: value,
      noConsumeTargets: false,
      data: { duration: instantDuration() },
    }, {
      activationOverride: specialActivation(condition),
    }));
    return [
      // a gain is a negative spend, which dnd5e adds to spent unclamped
      reset("Gain a Charge", "-min(1, @item.uses.spent)", "You hit a target with Timber. At the third charge, use Explode"),
      Timber.explode("Explode", 3, "the target takes an extra 3d6 Force damage"),
      Timber.explode("Explode: Wooden Target", 6, "a target made of wood takes an extra 6d6 Force damage"),
      reset("Lose the Charges", "@item.uses.value", "After 1 minute, or when you miss with Timber, attack a different target or attack with a different weapon"),
    ];
  }

  override get override(): IDDBOverrideData {
    if (this.stopDefaultActivity) return {};
    return {
      retainUseSpent: true,
      uses: limitedUses({ max: "3", spent: 3 }),
      data: { system: { damage: { base: { bonus: "@item.uses.value" } } } },
    };
  }

}
