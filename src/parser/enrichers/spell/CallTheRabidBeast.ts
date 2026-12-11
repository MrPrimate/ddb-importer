import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, activitySave, bonusActivation, rangePatch } from "../data/ActivityShapes";

const TARGET: I5eActivityTarget = { override: true, affects: { count: "1", type: "creature", choice: false, special: "" }, template: {} };

/**
 * DDB made the cast a Wisdom save against the spell DC, but the touched creature transforms with no
 * save; its DC 10 Wisdom save at the start of each turn is Control Save. Cast grants the 20
 * Temporary Hit Points and applies Rabid Beast, and Bite is the transformed creature's Bonus Action
 * attack. Bite lives on the caster's spell and rolls with the caster's Strength and proficiency, right
 * when the caster transforms; for another creature the card says to use its own, since an effect
 * cannot give that creature an activity.
 */
export default class CallTheRabidBeast extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        sort: 1,
        target: TARGET,
        healing: DDBEnricherData.basicDamagePart({ customFormula: "20", type: "temphp", scalingMode: "none", scalingNumber: null }),
      },
    };
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Bite",
        type: DDBEnricherData.ACTIVITY_TYPES.ATTACK,
        activation: bonusActivation("The transformed creature, while the spell lasts; another creature rolls with its own Strength and proficiency"),
        target: TARGET,
        build: {
          noeffect: true,
          generateRange: true,
          rangeOverride: rangePatch({ units: "ft", value: "5", override: true }),
          generateAttack: true,
          attackData: { ability: "str", type: "melee", classification: "weapon" },
          generateDamage: true,
          damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, bonus: "@mod", type: "slashing", scalingMode: "none", scalingNumber: null })],
        },
        overrides: { data: { sort: 2 } },
      }),
      slotFreeActivity({
        name: "Control Save",
        type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "At the start of each of the transformed creature's turns; a failure loses control",
        }),
        target: TARGET,
        build: {
          noeffect: true,
          generateSave: true,
          saveOverride: activitySave({ ability: ["wis"], dc: "10" }),
          generateDamage: false,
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
        name: "Rabid Beast",
        activityMatch: "Cast",
        options: {
          description: "You have 20 Temporary Hit Points and an AC of 17 if yours is lower. You deal an extra 5 damage with Strength-based attacks and can make a Bite attack (1d6 + your Strength modifier Slashing) as a Bonus Action. You are Immune to the Frightened condition, and can't maintain Concentration or cast spells. At the start of each of your turns, succeed on a DC 10 Wisdom saving throw or lose control: attack the closest creature within reach each turn, or move (Dashing if needed) to reach the nearest one.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.upgradeChange("17", 20, "system.attributes.ac.min"),
          DDBEnricherData.ChangeHelper.unsignedAddChange("5", 20, "system.rolls.damage.mwak.bonus"),
          DDBEnricherData.ChangeHelper.conditionImmunityChange("frightened"),
        ],
      },
    ];
  }

}
