import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation } from "../data/ActivityShapes";

/**
 * DDB rolls the 3d8 necrotic on the cast, halved on a save. The save is made once and deals
 * nothing; a target that fails takes the damage at the start of each of its turns, so the cast
 * applies a tracker and the rot is a slot-free damage activity: 3d8, 6d8 from a 7th-level slot and
 * 9d8 from a 9th. Raising and commanding the dead target is left to the caster.
 */
export default class KrailsRot extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      removeDamageParts: true,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Rot Damage",
        type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "At the start of each of the target's turns while the spell lasts",
        }),
        build: {
          noeffect: true,
          generateDamage: true,
          damageParts: [
            DDBEnricherData.basicDamagePart({
              // 3d8, 6d8 from a 7th-level slot, 9d8 from a 9th
              customFormula: "(3 + (3 * floor(@item.level / 7)) + (3 * floor(@item.level / 9)))d8",
              type: "necrotic",
              scalingMode: "none",
              scalingNumber: null,
            }),
          ],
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
        name: "Krail's Rot",
        activityMatch: "Cast",
        options: {
          durationSeconds: 60,
          description: "You take the rot's necrotic damage at the start of each of your turns. Reduced to 0 hit points, you have Disadvantage on death saving throws, and if you die the caster can raise you as a zombie (a ghoul from a 7th-level slot, a ghast from a 9th).",
        },
        changes: [
          DDBEnricherData.ChangeHelper.disadvantageDeathSaveChange(),
        ],
      },
    ];
  }

}
