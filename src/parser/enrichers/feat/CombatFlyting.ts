import DDBEnricherData from "../data/DDBEnricherData";
import { activitySave, durationPatch, limitedUses, rangePatch } from "../data/ActivityShapes";

/**
 * Northlands Combat Flyting. Taunt is a Bonus Action Charisma save (DC 8 + Charisma + Proficiency
 * Bonus) for an opponent within 30 feet; on a failure it takes -1 to attack rolls against you,
 * stacking with each later Taunt up to your Charisma modifier, for up to Proficiency Bonus rounds
 * while you keep spending the Bonus Action. DDB gives it Proficiency Bonus uses that never recover
 * and a 24 hour duration (the immunity after a success); neither is in the text. With AC5e the
 * applied effect is a penalty on the target's attacks against the taunter's token. dnd5e refreshes a
 * re-applied effect instead of adding a copy, so each stack is its own effect, up to -10 (a Charisma
 * of 30): on a later failed save the next one is applied and the previous removed.
 */
export default class CombatFlyting extends DDBEnricherData {

  /** The largest Charisma modifier, from a Charisma of 30. */
  static MAX_STACKS = 10;

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
      name: "Taunt",
      activationType: "bonus",
      targetType: "creature",
      targetCount: 1,
      noConsumeTargets: true,
      data: {
        range: rangePatch({ units: "ft", value: "30", override: true }),
        duration: durationPatch({ units: "inst", value: "", override: true }),
        save: activitySave({ ability: ["cha"], calculation: "cha" }),
      },
    };
  }

  override get override(): IDDBOverrideData {
    return {
      uses: limitedUses({ max: "", spent: null }),
    };
  }

  override get effects(): IDDBEffectHint[] {
    return Array.from({ length: CombatFlyting.MAX_STACKS }, (_, i) => i + 1).map((stack) => ({
      name: `Taunted (-${stack})`,
      activityMatch: "Taunt",
      ac5eChanges: [
        DDBEnricherData.ChangeHelper.ac5eChange(`bonus=-${stack}; opponentId === effectOriginTokenId`, 20, "flags.automated-conditions-5e.attack.bonus"),
      ],
      options: {
        durationSeconds: null,
        description: `-${stack} to attack rolls against the taunter after ${stack} failed save${stack > 1 ? "s" : ""} (up to the taunter's Charisma modifier); replaces the previous Taunted effect. Ends after the taunter's Proficiency Bonus in rounds, or sooner (see the feat).`,
      },
    }));
  }

}
