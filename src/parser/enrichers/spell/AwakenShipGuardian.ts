import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, activitySave, bonusActivation, targetPatch } from "../data/ActivityShapes";

/**
 * The cast awakens the guardian in a Large or larger ship for 24 hours: the ship has Immunity to
 * Fire damage. DDB made the retaliation save the cast; it is the slot-free Guardian's Wrath (a
 * Large or larger creature that damaged the ship, Wisdom save, 5d6 Psychic, half on a success).
 * Ship Repair is the Bonus Action heal for a spell slot of any level the caster expends by hand:
 * the spellcasting modifier, plus three times that slot's level as the situational bonus.
 */
export default class AwakenShipGuardian extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      removeDamageParts: true,
      data: {
        sort: 1,
        target: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          special: "A Large or larger ship",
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
        name: "Guardian's Wrath",
        type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "A Large or larger creature damages the ship",
        }),
        build: {
          noeffect: true,
          generateSave: true,
          saveOverride: activitySave({ ability: ["wis"], calculation: "spellcasting" }),
          generateDamage: true,
          onSave: "half",
          damageParts: [DDBEnricherData.basicDamagePart({ number: 5, denomination: 6, type: "psychic", scalingMode: "none", scalingNumber: null })],
        },
        overrides: { data: { sort: 2 } },
      }),
      slotFreeActivity({
        name: "Ship Repair",
        type: DDBEnricherData.ACTIVITY_TYPES.HEAL,
        activation: bonusActivation("While on the ship, expend a spell slot of any level by hand: add three times its level as the situational bonus"),
        build: {
          generateHealing: true,
          healingPart: DDBEnricherData.basicDamagePart({ customFormula: "@mod", type: "healing", scalingMode: "none", scalingNumber: null }),
        },
        overrides: { data: { sort: 3 } },
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Awaken Ship Guardian",
        activityMatch: "Cast",
        options: {
          description: "A protective spirit lives in the ship's hull: it has Immunity to Fire damage, and each time a Large or larger creature damages it, that creature makes a Wisdom saving throw, taking 5d6 Psychic damage on a failure or half as much on a success.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.damageImmunityChange("fire"),
        ],
      },
    ];
  }

}
