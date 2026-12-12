import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, descriptionPatch, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Cast grants the 3d6 Temporary Hit Points (DDB scaled them by "2d6 + 2" per slot level; the spell
 * adds 2d6) and marks the 10 minutes; Retaliation is the Piercing damage to a melee attacker, equal
 * to the Temporary Hit Points its hit took, entered by hand.
 */
export default class ThornArmor extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        sort: 1,
        target: targetPatch({ type: "willing", count: "1", choice: false, special: "", override: true }),
        healing: DDBEnricherData.basicDamagePart({ number: 3, denomination: 6, type: "temphp", scalingMode: "whole", scalingNumber: 2 }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Retaliation",
        type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "A creature hits the target with a melee attack roll while the spell lasts",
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
          damageParts: [DDBEnricherData.basicDamagePart({ customFormula: "0", type: "piercing", scalingMode: "none", scalingNumber: null })],
        },
        overrides: {
          data: {
            sort: 2,
            description: descriptionPatch({ chatFlavor: "Enter the Temporary Hit Points the attack took as a situational bonus." }),
          },
        },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Thorn Armor",
        activityMatch: "Cast",
        options: {
          durationSeconds: 600,
          description: "A creature that hits you with a melee attack roll takes Piercing damage equal to the Temporary Hit Points it took. The spell ends early if you have no Temporary Hit Points from it.",
        },
      },
    ];
  }

}
