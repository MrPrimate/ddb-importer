import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation } from "../data/ActivityShapes";

/**
 * The caster has Advantage on Charisma (Deception) checks. After failing one, they can deal the
 * slot-free Backlash (1d4 Psychic) to the creature they failed to deceive, which also has
 * Disadvantage on attack rolls until the start of the caster's next turn.
 */
export default class TrickstersBluff extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: { sort: 1 },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Backlash",
        type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "You fail a Charisma (Deception) check: the creature you failed to deceive",
        }),
        build: {
          generateDamage: true,
          damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 4, type: "psychic", scalingMode: "none", scalingNumber: null })],
        },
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
        name: "Trickster's Bluff: Silver Tongue",
        activityMatch: "Cast",
        options: {
          // the spell's duration, not the backlash's turn edge in the text
          expiry: null,
          description: "You have Advantage on Charisma (Deception) checks. When you fail one, you can deal 1d4 Psychic damage to the creature you failed to deceive, which has Disadvantage on attack rolls until the start of your next turn.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.advantageSkillChange("dec"),
        ],
      },
      {
        name: "Trickster's Bluff: Rattled",
        activityMatch: "Backlash",
        options: {
          expiry: "sourceStart",
          description: "You have Disadvantage on attack rolls until the start of the caster's next turn.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.disadvantageAttackChange(),
        ],
      },
    ];
  }

}
