import DDBEnricherData from "../data/DDBEnricherData";
import { SELF_RANGE, SELF_TARGET, slotFreeActivity } from "./_SlotFreeActivity";
import { actionActivation, activityActivation, activitySave, attackPatch, rangePatch } from "../data/ActivityShapes";

/**
 * The cast is a self utility (DDB rolled the damage as the cast). The melee spell attack against a
 * creature within 30 feet, 5d8 bludgeoning (+1d8 per slot level above 4th), is the slot-free Lash,
 * made as part of the casting and as an action on later turns. A hit Huge or smaller creature makes
 * the slot-free Lash Save: on a failure the caster knocks it Prone (the slot-free Knock Prone),
 * shoves it 5 feet or disarms it.
 */
export default class TentacleLash extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      removeDamageParts: true,
      data: {
        sort: 1,
        target: SELF_TARGET,
        range: SELF_RANGE,
      },
    };
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Lash",
        type: DDBEnricherData.ACTIVITY_TYPES.ATTACK,
        activation: actionActivation("As part of the casting, then as an action on each later turn"),
        build: {
          noeffect: true,
          generateAttack: true,
          generateDamage: true,
          damageParts: [
            DDBEnricherData.basicDamagePart({ number: 5, denomination: 8, type: "bludgeoning", scalingMode: "whole", scalingNumber: 1 }),
          ],
          generateRange: true,
          rangeOverride: rangePatch({ units: "ft", value: "30", override: true }),
        },
        overrides: {
          data: {
            sort: 2,
            attack: attackPatch({ ability: "spellcasting", type: "melee", classification: "spell" }),
          },
        },
      }),
      slotFreeActivity({
        name: "Lash Save",
        type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "The Lash hits a Huge or smaller creature; on a failure knock it Prone, shove it 5 feet or take one item it holds",
        }),
        build: {
          generateSave: true,
          saveOverride: activitySave({ ability: ["str"], calculation: "spellcasting" }),
          generateDamage: false,
        },
        overrides: { data: { sort: 3 } },
      }),
      // Prone is one of three outcomes the caster picks, so midi must not apply it on every failure
      slotFreeActivity({
        name: "Knock Prone",
        type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "The target fails the Lash Save and you knock it Prone",
        }),
        build: { generateDamage: false },
        overrides: { data: { sort: 4 } },
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Tentacle Lash: Prone",
        activityMatch: "Knock Prone",
        statuses: ["Prone"],
        options: {
          durationSeconds: null,
          expiry: null,
          description: "You are knocked Prone.",
        },
      },
    ];
  }

}
