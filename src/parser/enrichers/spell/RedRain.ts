import DDBEnricherData from "../data/DDBEnricherData";
import { hitDieCastActivities } from "./_HitDiceSpell";
import { SELF_TARGET, slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, activitySave, descriptionPatch } from "../data/ActivityShapes";

const AREA_CREATURES: I5eActivityTarget = { override: true, affects: { count: "", type: "creature", choice: false, special: "" }, template: {} };

/**
 * Grim Hollow blood magic: eight Hit Point Dice are spent with the slot, one cast per die size; the
 * roll of those dice when the spell ends is the days nothing returns or regrows, so it rides on the
 * cast. Beast and Plant Save is the Wisdom save of each Beast and Plant against Frightened, and
 * Exposure the 2d10 Necrotic for every 10 minutes in the rain. The Exhaustion level, the Hit Point
 * maximum drop and the failed saves against Poisoned are by hand.
 */
export default class RedRain extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      ...hitDieCastActivities({ count: 8, roll: { name: "Days Without Regrowth (when the spell ends)" }, target: SELF_TARGET }),
      slotFreeActivity({
        name: "Beast and Plant Save",
        type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        activation: activityActivation({ type: "special", value: 1, condition: "Each Beast and Plant in the rain" }),
        target: { ...AREA_CREATURES, affects: { ...AREA_CREATURES.affects, special: "Each Beast and Plant within 5 miles" } },
        build: {
          generateSave: true,
          saveOverride: activitySave({ ability: ["wis"], calculation: "spellcasting" }),
          generateDamage: false,
        },
        overrides: { data: { sort: 10, flags: { ddbimporter: { joinConcentration: true } } } },
      }),
      slotFreeActivity({
        name: "Exposure",
        type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "Every 10 minutes a creature is directly exposed to the rain",
        }),
        target: { ...AREA_CREATURES, affects: { ...AREA_CREATURES.affects, special: "Each creature directly exposed to the rain" } },
        build: {
          noeffect: true,
          generateDamage: true,
          damageParts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 10, type: "necrotic", scalingMode: "none", scalingNumber: null })],
        },
        overrides: {
          data: {
            sort: 11,
            description: descriptionPatch({ chatFlavor: "The creature also gains 1 Exhaustion level, and its Hit Point maximum drops by the Necrotic damage dealt until it removes every Exhaustion level from the spell." }),
          },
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
        name: "Red Rain: Frightened",
        statuses: ["Frightened"],
        activityMatch: "Beast and Plant Save",
        options: {
          durationSeconds: null,
          description: "You are Frightened until you have spent 1 minute outside the rain.",
        },
      },
    ];
  }

}
