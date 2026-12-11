import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, reactionActivation, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * The bond marks the willing target. Either of the pair can use a Reaction (Reroll) to let the
 * other reroll an ability check, attack roll or saving throw within 60 feet; each use lowers both
 * creatures' Hit Point maximums by 1d4 (Fate's Price, damage of the `maximum` type to both), until
 * the spell ends.
 */
export default class BoundFortunes extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        sort: 1,
        target: targetPatch({
          type: "willing",
          count: "1",
          choice: false,
          special: "Another willing creature",
          override: true,
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Reroll",
        type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        activation: reactionActivation("The bound creature within 60 feet makes an ability check, attack roll or saving throw; it rerolls and uses the new result"),
        build: { generateDamage: false },
        overrides: { data: { sort: 2 } },
      }),
      slotFreeActivity({
        name: "Fate's Price",
        type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "After each Reroll: both bound creatures; restore the Hit Point maximums when the spell ends",
        }),
        target: targetPatch({
          type: "creature",
          count: "2",
          choice: false,
          special: "You and the bound creature",
          template: templatePatch(),
          override: true,
        }),
        build: {
          noeffect: true,
          generateDamage: true,
          damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 4, type: "maximum", scalingMode: "none", scalingNumber: null })],
        },
        overrides: { data: { sort: 3 } },
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Bound Fortunes: Bound",
        activityMatch: "Cast",
        options: {
          description: "Your fate is bound to the caster's. While within 60 feet of each other, either of you can use a Reaction to let the other reroll an ability check, attack roll or saving throw. Each time, both of your Hit Point maximums are reduced by 1d4 until the spell ends; a creature reduced to 0 dies.",
        },
      },
    ];
  }

}
