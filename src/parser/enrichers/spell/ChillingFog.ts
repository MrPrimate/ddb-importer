import DDBEnricherData from "../data/DDBEnricherData";
import { selfRange } from "../data/ActivityShapes";

/**
 * Chilling Fog (D&D Beyond Drops, December 2026). A 20-foot Emanation of cold fog around the caster
 * for the duration, 10 feet larger per slot level above 3. Every creature inside it has Resistance
 * to Fire damage, which its region applies. The Heavily Obscured fog (clear to the caster and the
 * creatures they designate) has no dnd5e mechanic and stays in the description.
 */
export default class ChillingFog extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        range: selfRange(),
        target: {
          override: true,
          affects: { type: "creature", count: "", choice: false, special: "" },
          template: {
            count: "",
            contiguous: false,
            type: "radius",
            size: "20 + 10 * @scaling.increase",
            width: "",
            height: "",
            units: "ft",
          },
        },
        behaviors: [
          DDBEnricherData.BehaviorHelper.applyEffect({ effects: "Chilling Fog" }),
        ],
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Chilling Fog",
        standalone: true,
        changes: [DDBEnricherData.ChangeHelper.damageResistanceChange("fire")],
        options: {
          durationSeconds: 600,
          description: "Within the Chilling Fog: Resistance to Fire damage. The fog is Heavily Obscured except for the caster and the creatures they designated.",
        },
      },
    ];
  }

}
