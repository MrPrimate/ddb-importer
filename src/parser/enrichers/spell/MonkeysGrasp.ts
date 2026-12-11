import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { actionActivation, activityActivation, targetPatch } from "../data/ActivityShapes";

/**
 * DDB rolled the start-of-turn damage as the cast. The paw grapples with the caster's spellcasting
 * ability: under the 2024 rules the target makes a Strength or Dexterity save against the spell
 * save DC, and a failure grapples it (the effect ends with the concentration). The 1d8 necrotic at
 * the start of each of its turns and the escape check are slot-free follow-ups.
 */
export default class MonkeysGrasp extends DDBEnricherData {

  static DC: I5eActivitySave["dc"] = { calculation: "spellcasting", formula: "" };

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Grasp",
      removeDamageParts: true,
      data: {
        save: { ability: ["str", "dex"], dc: MonkeysGrasp.DC },
        damage: { onSave: "none" },
        target: targetPatch({
          type: "creature",
          count: "@item.level - 1",
          choice: false,
          special: "A Huge or smaller creature on the ground (one more per slot level above 2nd), within 60 feet of each other",
          override: true,
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Turn Start Damage",
        type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "The start of each of the grappled creature's turns",
        }),
        build: {
          noeffect: true,
          generateDamage: true,
          damageParts: [
            DDBEnricherData.basicDamagePart({ number: 1, denomination: 8, type: "necrotic", scalingMode: "none", scalingNumber: null }),
          ],
        },
      }),
      slotFreeActivity({
        name: "Escape",
        type: DDBEnricherData.ACTIVITY_TYPES.CHECK,
        activation: actionActivation("The grappled creature tries to escape"),
        build: {
          noeffect: true,
          generateCheck: true,
          checkOverride: { associated: ["ath", "acr"], ability: "", dc: MonkeysGrasp.DC },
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
        name: "Monkey's Grasp: Grappled",
        activityMatch: "Grasp",
        statuses: ["Grappled"],
        options: {
          description: "Grappled by an ethereal monkey paw: take 1d8 necrotic damage at the start of each of your turns. Use your action to escape (Athletics or Acrobatics against the spell save DC); the paw then disappears.",
        },
      },
    ];
  }

}
