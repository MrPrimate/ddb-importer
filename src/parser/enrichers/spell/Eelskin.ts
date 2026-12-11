import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, targetPatch } from "../data/ActivityShapes";

/**
 * The cast is a touch utility applying Eelskin to a willing creature: its Unarmed Strikes and
 * natural weapons count as magical, it has advantage against being grappled or restrained and
 * disadvantage on its own grapples (a reminder: no flag is limited to those checks). The first hit
 * on each of its turns deals the slot-free Discharge, 1d8 lightning plus 1d8 for every two slot
 * levels above 2nd (`half` scaling), which doubles on a Critical Hit.
 */
export default class Eelskin extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      removeDamageParts: true,
      data: {
        sort: 1,
        target: targetPatch({ type: "willing", count: "1", choice: false, special: "", override: true }),
      },
    };
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Discharge",
        type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "The first time the creature hits with an Unarmed Strike or a natural weapon on its turn",
        }),
        build: {
          noeffect: true,
          generateDamage: true,
          damageParts: [
            DDBEnricherData.basicDamagePart({ number: 1, denomination: 8, type: "lightning", scalingMode: "half", scalingNumber: 1 }),
          ],
        },
        overrides: { allowCritical: true, data: { sort: 2 } },
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Eelskin",
        activityMatch: "Cast",
        options: {
          description: "Your Unarmed Strikes and natural weapon attacks are magical. The first time you hit with one on your turn it deals extra lightning damage. You have advantage on checks and saving throws to avoid being grappled or restrained, and disadvantage on your attempts to grapple another creature.",
        },
      },
    ];
  }

}
