import DDBEnricherData from "../data/DDBEnricherData";
import { hitDieActivityNames, hitDieCastActivities } from "./_HitDiceSpell";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, activityRoll, activitySave, bonusActivation } from "../data/ActivityShapes";

const TARGET: I5eActivityTarget = { override: true, affects: { count: "1", type: "creature", choice: false, special: "" }, template: {} };

/**
 * Grim Hollow blood magic: eight Hit Point Dice are spent with the slot and rolled as the target's
 * creeping death threshold, one cast per die size. As a Bonus Action the caster forces a
 * Constitution save (Bonus Action Save) and rolls 2d6 for the threshold increase, halved on a
 * success (Threshold Increase). The threshold, the death and the three successes are by hand.
 */
export default class CreepingDeath extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      ...hitDieCastActivities({ count: 8, roll: { name: "Creeping Death Threshold" }, target: TARGET }),
      slotFreeActivity({
        name: "Bonus Action Save",
        type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        activation: bonusActivation("While the spell lasts"),
        target: TARGET,
        build: {
          noeffect: true,
          generateSave: true,
          saveOverride: activitySave({ ability: ["con"], calculation: "spellcasting" }),
          generateDamage: false,
        },
        overrides: { data: { sort: 10 } },
      }),
      slotFreeActivity({
        name: "Threshold Increase",
        type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "After the Bonus Action save: add the roll on a failure, half on a success",
        }),
        target: TARGET,
        build: {
          noeffect: true,
          generateRoll: true,
          rollOverride: activityRoll({ formula: "2d6", name: "Threshold Increase" }),
        },
        overrides: { data: { sort: 11 } },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Creeping Death",
        activitiesMatch: hitDieActivityNames("Cast Spell"),
        options: {
          description: "If your Hit Points drop to your creeping death threshold or lower, you die. The caster can force a Constitution saving throw as a Bonus Action, raising the threshold by 2d6 on a failure or half that on a success; three successes end the spell.",
        },
      },
    ];
  }

}
