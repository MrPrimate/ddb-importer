import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activitySave } from "../data/ActivityShapes";

/**
 * The Magus Class. The save only frightens; the Psychic die is extra damage whenever the caster
 * damages the frightened target, and Prone follows a failed Dexterity save after the target
 * willingly moves more than half its Speed. DDB rolls the die on the save and the parser linked
 * Prone to it, so both move to their own activities.
 */
export default class MortalTerror extends DDBEnricherData {

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Frighten",
      removeDamageParts: true,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Terror Damage",
        type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        activation: { type: "special", value: null, condition: "You deal damage to the frightened target with an attack or spell" },
        target: null,
        build: {
          generateTarget: true,
          generateDamage: true,
          partialDamageParts: [0],
        },
        overrides: {
          noeffect: true,
        },
      }),
      slotFreeActivity({
        name: "Hasty Movement",
        type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        activation: { type: "special", value: null, condition: "The frightened target willingly moves more than half its Speed in a turn" },
        target: null,
        build: {
          generateTarget: true,
          generateSave: true,
          saveOverride: activitySave({ ability: ["dex"], calculation: "spellcasting" }),
        },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Mortal Terror: Frightened",
        activityMatch: "Frighten",
        statuses: ["frightened"],
        changes: [
          DDBEnricherData.ChangeHelper.disadvantageSkillChange("prc"),
        ],
        options: {
          description: "Disadvantage on Wisdom (Perception) checks to notice anything other than the caster. If it cannot see the caster on its turn, it can use its action to repeat the save.",
        },
      },
      {
        name: "Prone",
        activityMatch: "Hasty Movement",
        statuses: ["prone"],
        options: {
          durationSeconds: null,
        },
      },
    ];
  }

}
