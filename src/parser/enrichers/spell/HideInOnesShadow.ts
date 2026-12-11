import DDBEnricherData from "../data/DDBEnricherData";
import { targetPatch } from "../data/ActivityShapes";

/**
 * The touched willing creature becomes part of its shadow for up to 3 hours: incorporeal and immune
 * to every damage type but psychic and radiant. Stepping out, or losing the light that casts the
 * shadow, ends the spell.
 */
export default class HideInOnesShadow extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        target: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          special: "Willing creature",
          override: true,
        }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Hide in One's Shadow",
        activityMatch: "Cast",
        options: {
          durationSeconds: 10800,
          description: "You and what you carry are part of your shadow: incorporeal, weightless and immune to all damage but psychic and radiant. You move along surfaces as a shadow would. Step out of the shadow at will to end the spell; it also ends if the light casting your shadow is removed or floods it.",
        },
        changes: DDBEnricherData.allDamageTypes(["psychic", "radiant"]).map((damage) =>
          DDBEnricherData.ChangeHelper.damageImmunityChange(damage),
        ),
      },
    ];
  }

}
