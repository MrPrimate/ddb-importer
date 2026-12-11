import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, targetPatch } from "../data/ActivityShapes";

/**
 * Cast is DDB's Charisma save (4d10 Psychic, half on a success): a failure is Incapacitated until
 * the start of the caster's next turn. DDB also stunned it; only a failure by 5 or more is Stunned,
 * which neither dnd5e nor midi can tell, so Stunned is on the slot-free Failed by 5 or More.
 */
export default class SkaldicScolding extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        sort: 1,
        target: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          special: "The creature that damaged you",
          override: true,
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Failed by 5 or More",
        type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "The creature failed the save by 5 or more",
        }),
        build: { generateDamage: false },
        overrides: { data: { sort: 2 } },
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Skaldic Scolding: Incapacitated",
        activityMatch: "Cast",
        statuses: ["Incapacitated"],
        options: {
          expiry: "sourceStart",
          description: "You are Incapacitated until the start of the caster's next turn.",
        },
      },
      {
        name: "Skaldic Scolding: Stunned",
        activityMatch: "Failed by 5 or More",
        statuses: ["Stunned"],
        options: {
          expiry: "sourceStart",
          description: "You failed the save by 5 or more: you are Stunned instead until the start of the caster's next turn.",
        },
      },
    ];
  }

}
