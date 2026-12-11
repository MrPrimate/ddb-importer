import DDBEnricherData from "../data/DDBEnricherData";
import { SELF_RANGE, SELF_TARGET, slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Cast is the Wisdom save of the creatures the caster picks within 60 feet of the point: a failure
 * is Frightened of the caster for the minute. DDB rolled the caster's 3d6 Necrotic with the save; it
 * is the slot-free Extra Necrotic Damage on each attack against a Frightened enemy. While at least
 * one creature stays Frightened the caster's Speed is doubled, the slot-free Howl's Strength.
 */
export default class FenrissHowl extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      removeDamageParts: true,
      data: {
        sort: 1,
        target: targetPatch({
          type: "creature",
          choice: true,
          special: "Creatures you choose that can hear you",
          template: templatePatch({ type: "sphere", size: "60", units: "ft" }),
          override: true,
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Howl's Strength",
        type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "While at least one creature is Frightened by the spell",
        }),
        target: SELF_TARGET,
        build: { generateDamage: false, generateRange: true, rangeOverride: SELF_RANGE },
        overrides: { data: { sort: 2 } },
      }),
      slotFreeActivity({
        name: "Extra Necrotic Damage",
        type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "Each of your attacks that hits a Frightened enemy",
        }),
        build: {
          noeffect: true,
          generateDamage: true,
          damageParts: [DDBEnricherData.basicDamagePart({ number: 3, denomination: 6, type: "necrotic", scalingMode: "none", scalingNumber: null })],
        },
        overrides: { allowCritical: true, data: { sort: 3 } },
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Fenris's Howl: Frightened",
        activityMatch: "Cast",
        statuses: ["Frightened"],
        options: {
          description: "You are Frightened of the caster for the spell's duration.",
        },
      },
      {
        name: "Fenris's Howl: Strength from Fear",
        activityMatch: "Howl's Strength",
        options: {
          durationSeconds: 60,
          expiry: null,
          description: "Your Speed is doubled while at least one creature remains Frightened by the spell (remove this when none is), and your attacks deal an extra 3d6 Necrotic damage to Frightened enemies.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.movementMultiplierChange("2"),
        ],
      },
    ];
  }

}
