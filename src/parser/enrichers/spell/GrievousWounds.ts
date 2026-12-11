import DDBEnricherData from "../data/DDBEnricherData";
import { targetPatch } from "../data/ActivityShapes";

/**
 * DDB sent a bare utility. The target, a creature the caster can see, loses its damage Resistances
 * and Immunities, is Vulnerable to all damage and has Disadvantage on saving throws until the end
 * of the caster's next turn. There is no save.
 */
export default class GrievousWounds extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        target: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          special: "A creature you can see",
          override: true,
        }),
      },
    };
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Grievous Wounds",
        activityMatch: "Cast",
        options: {
          durationSeconds: null,
          expiry: "sourceEnd",
          description: "You lose your damage Resistances and Immunities, have Vulnerability to all damage and have Disadvantage on saving throws.",
        },
        changes: [
          // an empty override leaves the set holding one blank entry, which matches no damage type
          DDBEnricherData.ChangeHelper.overrideChange("", 30, "system.traits.dr.value"),
          DDBEnricherData.ChangeHelper.overrideChange("", 30, "system.traits.di.value"),
          DDBEnricherData.ChangeHelper.damageVulnerabilityChange("ALL"),
          DDBEnricherData.ChangeHelper.ruleDisadvantageChange("save"),
        ],
      },
    ];
  }

}
