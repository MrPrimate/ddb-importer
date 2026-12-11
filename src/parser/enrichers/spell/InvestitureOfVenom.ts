import DDBEnricherData from "../data/DDBEnricherData";
import { SELF_TARGET, slotFreeActivity } from "./_SlotFreeActivity";
import { actionActivation, activitySave, activityTarget, activityTemplate, bonusActivation, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * DDB made the cast the venom Line. Cast gives the caster Immunity to Poison damage and the Poisoned
 * condition for the spell; Venom Line is the slot-free Magic action save (4d6 Poison, half on a
 * success, Poisoned to the end of the caster's next turn on a failure), and Weaken is the Bonus
 * Action save that strips one Poison defence, which is text since the caster picks which.
 */
export default class InvestitureOfVenom extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        sort: 1,
        target: SELF_TARGET,
      },
    };
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Venom Line",
        type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        activation: actionActivation("Magic action while the spell lasts"),
        target: activityTarget({
          type: "creature",
          template: activityTemplate({ count: "1", type: "line", size: "15", width: "5" }),
        }),
        build: {
          generateSave: true,
          saveOverride: activitySave({ ability: ["con"], calculation: "spellcasting" }),
          generateDamage: true,
          onSave: "half",
          damageParts: [DDBEnricherData.basicDamagePart({ number: 4, denomination: 6, type: "poison", scalingMode: "none", scalingNumber: null })],
        },
        overrides: { data: { sort: 2, flags: { ddbimporter: { joinConcentration: true } } } },
      }),
      slotFreeActivity({
        name: "Weaken",
        type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        activation: bonusActivation("A creature you can see within 30 feet"),
        target: targetPatch({ type: "creature", count: "1", choice: false, special: "", template: templatePatch(), override: true }),
        build: {
          generateSave: true,
          saveOverride: activitySave({ ability: ["con"], calculation: "spellcasting" }),
          generateDamage: false,
        },
        overrides: { data: { sort: 3, flags: { ddbimporter: { joinConcentration: true } } } },
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Venomous Investiture",
        activityMatch: "Cast",
        options: {
          // the Weaken text would otherwise end the spell's own effect at the end of the next turn
          expiry: null,
          description: "You are Immune to Poison damage and the Poisoned condition, and can tell whether creatures you can see within 30 feet resist or are immune to Poison damage or the Poisoned condition.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.damageImmunityChange("poison"),
          DDBEnricherData.ChangeHelper.conditionImmunityChange("poisoned"),
        ],
      },
      {
        name: "Venom Line: Poisoned",
        statuses: ["Poisoned"],
        activityMatch: "Venom Line",
        options: {
          durationSeconds: null,
          expiry: "sourceEnd",
        },
      },
      {
        name: "Venom Weakness",
        activityMatch: "Weaken",
        options: {
          durationSeconds: null,
          expiry: "sourceEnd",
          description: "Until the end of the caster's next turn, you lose the Poison Resistance, Poison Immunity or Poisoned Immunity the caster chose.",
        },
      },
    ];
  }

}
