import DDBEnricherData from "../data/DDBEnricherData";
import { SELF_RANGE, SELF_TARGET, slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, activityTarget } from "../data/ActivityShapes";

/**
 * DDB rolls the 4d6 force as the cast. The cast turns the caster (and one willing creature touched
 * per slot level above 2nd) into a shadow: immunity to nonmagical bludgeoning, piercing and
 * slashing, and an AC5e opt-in for the Advantage on Stealth checks in darkness or dim light. The
 * force damage is for returning to normal form in a space too small, pushed to the nearest space
 * within 50 feet (1d6 more per extra 10 feet, added by hand), a slot-free activity.
 */
export default class Slither extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        target: activityTarget({
          type: "creature",
          count: "@item.level - 1",
          special: "You, and one willing creature you touch per slot level above 2nd",
          prompt: true,
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Squeezed Out",
        type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "Returning to normal form in a space too small: pushed to the nearest space within 50 feet, +1d6 per extra 10 feet",
        }),
        target: SELF_TARGET,
        build: {
          generateRange: true,
          rangeOverride: SELF_RANGE,
          noeffect: true,
          generateDamage: true,
          damageParts: [
            DDBEnricherData.basicDamagePart({ number: 4, denomination: 6, type: "force", scalingMode: "none", scalingNumber: null }),
          ],
        },
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Slither",
        activityMatch: "Cast",
        options: {
          description: "You are a shadow: you can slide through tiny openings and move up to your full speed. Advantage on Dexterity (Stealth) checks in darkness or dim light, and Immunity to nonmagical bludgeoning, piercing and slashing damage. You can't talk, manipulate objects, attack or cast spells, and what you carry can't be used. Dismiss the form as an action.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.damageImmunityChange("bludgeoning"),
          DDBEnricherData.ChangeHelper.damageImmunityChange("piercing"),
          DDBEnricherData.ChangeHelper.damageImmunityChange("slashing"),
          DDBEnricherData.ChangeHelper.unsignedAddChange("mgc", 20, "system.traits.di.bypasses"),
        ],
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange(
            "optin; name=Slither; description=Stealth check made in darkness or dim light; skill.ste",
            20,
            "flags.automated-conditions-5e.check.advantage",
          ),
        ],
      },
    ];
  }

}
