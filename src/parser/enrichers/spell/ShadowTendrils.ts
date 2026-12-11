import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { actionActivation, activityActivation, activitySave } from "../data/ActivityShapes";

/**
 * DDB applies the restraint on a hit as well as on the failed save. The cast is the first melee
 * spell attack (2d8 cold), and later attacks are a slot-free action; a hit calls for the Dexterity
 * save that restrains, which joins the concentration so the restraint ends with the spell. A
 * creature that starts its turn restrained takes the cold damage again, and it can use its action on
 * a Dexterity check against the spell save DC to escape. Dragging a restrained creature 15 feet and
 * re-forming destroyed tendrils are bonus actions left to the table.
 */
export default class ShadowTendrils extends DDBEnricherData {

  static ATTACK: I5eActivityAttack = {
    ability: "spellcasting",
    type: { value: "melee", classification: "spell" },
  };

  static cold(): I5eDamagePart {
    return DDBEnricherData.basicDamagePart({ number: 2, denomination: 8, type: "cold", scalingMode: "none", scalingNumber: null });
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
    };
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Tendril Attack",
        type: DDBEnricherData.ACTIVITY_TYPES.ATTACK,
        activation: actionActivation("On a later turn while you concentrate on the spell"),
        build: {
          noeffect: true,
          generateAttack: true,
          attackOverride: ShadowTendrils.ATTACK,
          generateDamage: true,
          damageParts: [ShadowTendrils.cold()],
        },
      }),
      slotFreeActivity({
        name: "Save",
        type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        activation: activityActivation({ type: "special", value: 1, condition: "The tendrils' attack hits" }),
        build: {
          generateSave: true,
          generateDamage: false,
          saveOverride: activitySave({ ability: ["dex"], calculation: "spellcasting" }),
        },
        overrides: {
          data: { flags: { ddbimporter: { joinConcentration: true } } },
        },
      }),
      slotFreeActivity({
        name: "Restrained Damage",
        type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "A creature starts its turn restrained by the tendrils",
        }),
        build: {
          noeffect: true,
          generateDamage: true,
          damageParts: [ShadowTendrils.cold()],
        },
      }),
      slotFreeActivity({
        name: "Escape",
        type: DDBEnricherData.ACTIVITY_TYPES.CHECK,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "A restrained creature uses its action to free itself",
        }),
        build: {
          noeffect: true,
          generateCheck: true,
          checkOverride: { associated: [], ability: "dex", dc: { calculation: "spellcasting", formula: "" } },
        },
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Shadow Tendrils: Restrained",
        activityMatch: "Save",
        statuses: ["Restrained"],
        options: {
          description: "Restrained by the tendrils: take 2d8 cold damage at the start of each of your turns. Use your action on a Dexterity check against the spell save DC to free yourself.",
        },
      },
    ];
  }

}
