import DDBEnricherData from "../data/DDBEnricherData";
import { SELF_TARGET, slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, descriptionPatch, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * DDB sent an empty damage roll beside the Temporary Hit Points. Cast grants the 2d10 Temporary Hit
 * Points (2d10 more per slot level above 1st) and marks the minute; Retaliation is the Force damage
 * to a melee attacker, equal to the Temporary Hit Points its hit took, entered by hand.
 */
export default class ArcaneAegis extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        sort: 1,
        target: SELF_TARGET,
        healing: DDBEnricherData.basicDamagePart({ number: 2, denomination: 10, type: "temphp", scalingMode: "whole", scalingNumber: 2 }),
      },
    };
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Retaliation",
        type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "A creature hits you with a melee attack roll while the spell lasts",
        }),
        target: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          special: "The attacker",
          template: templatePatch(),
          override: true,
        }),
        build: {
          noeffect: true,
          generateDamage: true,
          damageParts: [DDBEnricherData.basicDamagePart({ customFormula: "0", type: "force", scalingMode: "none", scalingNumber: null })],
        },
        overrides: {
          data: {
            sort: 2,
            description: descriptionPatch({ chatFlavor: "Enter the Temporary Hit Points the attack took from you as a situational bonus." }),
          },
        },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Arcane Aegis",
        activityMatch: "Cast",
        options: {
          durationSeconds: 60,
          description: "A creature that hits you with a melee attack roll takes Force damage equal to the Temporary Hit Points it took. The spell ends early if you have no Temporary Hit Points.",
        },
      },
    ];
  }

}
