import DDBEnricherData from "../../data/DDBEnricherData";
import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { actionActivation, activityConsumption, feetRange, itemUsesTarget, targetPatch } from "../../data/ActivityShapes";

/**
 * Celestial Blessing: one use of the recharge picks Odin's Strength (friendly creatures within 60
 * feet deal an extra 1d8 radiant with weapon hits and may add a d6 to attack rolls) or Valkyries'
 * Mercy (one friendly creature at 0 hit points regains 3d8). The text gives Odin's Strength no
 * duration, so its effect stays until removed; hearing the prayer and the once-per-long-rest limit
 * on a Mercy target are by hand.
 */
export default class CelestialBlessing extends _MonsterFeatureSupport {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Odin's Strength",
      targetType: "ally",
      data: {
        range: feetRange(60),
        target: targetPatch({ override: true, type: "ally", count: "", choice: true }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const heal = this.extra("Valkyries' Mercy", "ddbValkyrieMercy", DDBEnricherData.ACTIVITY_TYPES.HEAL, {
      generateHealing: true,
      healingPart: this.damage("3d8", "healing"),
      // either blessing spends the recharge
      generateConsumption: true,
      consumptionOverride: activityConsumption({ targets: [itemUsesTarget()], spellSlot: false }),
      activationOverride: actionActivation("One friendly creature the einherjar can see that has been reduced to 0 hit points."),
      targetOverride: _MonsterFeatureSupport.targetWith({ type: "ally", count: "1" }),
      rangeOverride: feetRange(60),
    });
    return [{ ...heal, overrides: { noeffect: true } }];
  }

  override get effects(): IDDBEffectHint[] {
    const C = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Odin's Strength",
        activityMatch: "Odin's Strength",
        options: {
          description: "Weapon hits deal an extra 1d8 radiant damage, and attack rolls can add a d6.",
        },
        changes: [
          C.ruleBonusChange("damage", "1d8[radiant]", { conditions: [C.WEAPON_ATTACK_FILTER] }),
          C.ruleBonusChange("attack", "1d6"),
        ],
      },
    ];
  }

}
