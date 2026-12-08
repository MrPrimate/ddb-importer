import DDBEnricherData from "../data/DDBEnricherData";
import { SELF_RANGE, SELF_TARGET } from "./_SlotFreeActivity";

/**
 * Swallowing the failed spell gives one of three benefits, each its own activity spending the
 * slot: hit points (1d4 + spellcasting modifier), +15 feet of speed until the end of the caster's
 * next turn, or a d4 added to one ability check of the caster's choice before then. With AC5e it is
 * a once-only opt-in bonus, so it is spent only on the chosen check; natively it is a check bonus
 * that DAE removes after an ability or skill check under midi, and otherwise by hand.
 */
export default class SwallowMagic extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Regain Hit Points",
      data: {
        sort: 1,
        healing: DDBEnricherData.basicDamagePart({ number: 1, denomination: 4, bonus: "@mod", type: "healing", scalingMode: "none", scalingNumber: null }),
      },
    };
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  /** Another benefit of the same casting, so it spends the slot like the main activity. */
  benefit(name: string, sort: number): IDDBAdditionalActivity {
    return {
      init: { name, type: DDBEnricherData.ACTIVITY_TYPES.UTILITY },
      build: {
        generateActivation: true,
        generateRange: true,
        rangeOverride: SELF_RANGE,
        generateTarget: true,
        targetOverride: SELF_TARGET,
        generateDamage: false,
        generateHealing: false,
      },
      overrides: { data: { sort } },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      this.benefit("Increase Speed", 2),
      this.benefit("Ability Check Bonus", 3),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    const checkDescription = "Once before the end of your next turn, add 1d4 to one ability check of your choice.";
    return [
      {
        name: "Swallow Magic: Speed",
        activityMatch: "Increase Speed",
        options: {
          expiry: "sourceEnd",
          description: "Your speed increases by 15 feet until the end of your next turn.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.movementBonusChange("15"),
        ],
      },
      {
        name: "Swallow Magic: Check Bonus (native)",
        activityMatch: "Ability Check Bonus",
        ac5eNever: true,
        options: {
          expiry: "sourceEnd",
          description: `${checkDescription} The bonus applies to every check while this lasts: remove it after the check you chose.`,
        },
        changes: [
          DDBEnricherData.ChangeHelper.unsignedAddChange("+1d4", 20, "system.rolls.ability.check.bonus"),
        ],
        daeSpecialDurations: ["isCheck", "isSkill"],
      },
      {
        name: "Swallow Magic: Check Bonus (AC5e)",
        activityMatch: "Ability Check Bonus",
        ac5eOnly: true,
        options: {
          expiry: "sourceEnd",
          description: checkDescription,
        },
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange("bonus=1d4; once; optin", 20, "flags.automated-conditions-5e.check.bonus"),
        ],
      },
    ];
  }

}
