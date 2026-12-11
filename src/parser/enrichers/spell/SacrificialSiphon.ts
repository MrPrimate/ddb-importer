import DDBEnricherData from "../data/DDBEnricherData";
import { SELF_RANGE, slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, activitySave } from "../data/ActivityShapes";

/**
 * Sacrificial Siphon: a Charisma save. The cursed target subtracts 1d4 from attack rolls and ability
 * checks; the caster takes a Reaction for 10 Temporary Hit Points when it is damaged. On a success
 * the caster gains 5 Temporary Hit Points and the target subtracts 1d4 from ability checks briefly.
 */
export default class SacrificialSiphon extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast Spell",
      data: {
        save: activitySave({
          ability: ["cha"],
          calculation: "spellcasting",
        }),
      },
    };
  }

  /** DDB's temporary hit point modifier would add its own heal; the reaction and save activities replace it. */
  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  static tempHPActivity(name: string, amount: string, activationType: TActivationCost): IDDBAdditionalActivity {
    return slotFreeActivity({
      name,
      type: DDBEnricherData.ACTIVITY_TYPES.HEAL,
      activation: activityActivation({
        type: activationType,
        value: 1,
      }),
      target: null,
      build: {
        generateDamage: false,
        generateHealing: true,
        noeffect: true,
        generateRange: true,
        rangeOverride: SELF_RANGE,
        healingPart: DDBEnricherData.basicDamagePart({ bonus: amount, type: "temphp", scalingMode: "none" }),
      },
      overrides: {
        targetType: "self",
      },
    });
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      SacrificialSiphon.tempHPActivity("Siphon (Reaction)", "10", "reaction"),
      SacrificialSiphon.tempHPActivity("Saved: Temporary Hit Points", "5", "special"),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Siphoned",
        activityMatch: "Cast Spell",
        options: {
          // the text's "until the start of your next turn" belongs to the successful save, not the curse
          expiry: null,
          description: "Cursed: subtract 1d4 from your attack rolls and ability checks. When you take damage, the caster can take a Reaction to gain 10 Temporary Hit Points.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.ruleBonusChange("attack", "-1d4"),
          DDBEnricherData.ChangeHelper.ruleBonusChange("check", "-1d4"),
        ],
      },
      {
        name: "Sacrificial Siphon: Resisted",
        activityMatch: "Cast Spell",
        onSave: true,
        options: {
          durationSeconds: null,
          expiry: "sourceStart",
          description: "On a successful save: subtract 1d4 from your ability checks until the start of the caster's next turn.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.ruleBonusChange("check", "-1d4"),
        ],
      },
    ];
  }

}
