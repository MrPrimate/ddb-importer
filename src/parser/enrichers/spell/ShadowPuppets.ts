import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, activitySave } from "../data/ActivityShapes";

/**
 * The cast animates the target's shadow (a marker effect for the concentration). Its attack is a
 * slot-free melee spell attack, a bonus action on the turn the spell is cast and an action on later
 * turns, so there is one activity for each. A hit deals 2d8 psychic (+1d8 per slot level above 2nd)
 * and calls for the Intelligence save, whose failure incapacitates until the start of the caster's
 * next turn or the spell ends (the save joins the concentration).
 */
export default class ShadowPuppets extends DDBEnricherData {

  static ATTACK: I5eActivityAttack = {
    ability: "spellcasting",
    type: { value: "melee", classification: "spell" },
  };

  static TARGET: I5eActivityTarget = { override: true, affects: { count: "1", type: "creature", choice: false, special: "The creature whose shadow is animated" }, template: {} };

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      removeDamageParts: true,
      data: {
        sort: 1,
        target: ShadowPuppets.TARGET,
      },
    };
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  attackActivity(name: string, activation: I5eActivityActivation, sort: number): IDDBAdditionalActivity {
    return slotFreeActivity({
      name,
      type: DDBEnricherData.ACTIVITY_TYPES.ATTACK,
      activation,
      target: ShadowPuppets.TARGET,
      build: {
        noeffect: true,
        generateAttack: true,
        attackOverride: ShadowPuppets.ATTACK,
        generateDamage: true,
        damageParts: [
          DDBEnricherData.basicDamagePart({ number: 2, denomination: 8, type: "psychic", scalingMode: "whole", scalingNumber: 1 }),
        ],
      },
      overrides: { data: { sort } },
    });
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      this.attackActivity("Bonus Attack", { type: "bonus", value: 1, condition: "When you cast the spell" }, 2),
      this.attackActivity("Shadow Attack", { type: "action", value: 1, condition: "On a later turn while you concentrate on the spell" }, 3),
      slotFreeActivity({
        name: "Save vs Incapacitation",
        type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        activation: activityActivation({ type: "special", value: 1, condition: "The shadow's attack hits" }),
        target: ShadowPuppets.TARGET,
        build: {
          generateSave: true,
          generateDamage: false,
          saveOverride: activitySave({ ability: ["int"], calculation: "spellcasting" }),
        },
        overrides: { data: { sort: 4, flags: { ddbimporter: { joinConcentration: true } } } },
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        activityMatch: "Cast",
        name: "Animated Shadow",
        options: {
          expiry: null,
          description: "Your shadow is animated and attacks you while the caster concentrates.",
        },
      },
      {
        activityMatch: "Save vs Incapacitation",
        name: "Shadow Puppets: Incapacitated",
        statuses: ["Incapacitated"],
        options: {
          expiry: "sourceStart",
          description: "Incapacitated until the start of the caster's next turn.",
        },
      },
    ];
  }

}
