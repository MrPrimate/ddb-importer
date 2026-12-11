import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { specialActivation } from "../data/ActivityShapes";

/**
 * Bolster from Death (D&D Beyond Drops, December 2026). Casting grants the caster 15 Temporary Hit
 * Points (5 more per slot level above 3) and, for 10 minutes, +15 feet of Speed and Advantage on
 * Strength, Dexterity and Constitution saves; the spell ends early when the Temporary Hit Points
 * are gone, which is left to the player. Bolstered Attacks is a slot-free damage activity for the
 * once-per-round extra 2d6 Necrotic (1d6 more per slot level above 3).
 */
export default class BolsterFromDeath extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      targetSelf: true,
      noTemplate: true,
      data: {
        healing: DDBEnricherData.basicDamagePart({
          bonus: "15",
          types: ["temphp"],
          scalingMode: "whole",
          scalingNumber: 0,
          scalingFormula: "5",
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Bolstered Attacks",
        type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        activation: specialActivation("Once per round, when you hit a creature with an attack roll"),
        build: {
          generateDamage: true,
          allowCritical: true,
          noeffect: true,
          damageParts: [
            DDBEnricherData.basicDamagePart({ number: 2, denomination: 6, types: ["necrotic"], scalingMode: "whole", scalingNumber: 1 }),
          ],
        },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Bolster from Death",
        activityMatch: "Cast",
        changes: [
          DDBEnricherData.ChangeHelper.movementBonusChange("15"),
          ...["str", "dex", "con"].map((ability) => DDBEnricherData.ChangeHelper.abilitySaveRollModeChange(ability, 1)),
        ],
        options: {
          durationSeconds: 600,
          description: "Speed +15 feet, Advantage on Strength, Dexterity and Constitution saving throws, and once per round an extra 2d6 Necrotic damage on a hit (1d6 more per slot level above 3). Ends early if you have no Temporary Hit Points.",
        },
      },
    ];
  }

}
