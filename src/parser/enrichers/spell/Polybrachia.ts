import DDBEnricherData from "../data/DDBEnricherData";
import { targetPatch } from "../data/ActivityShapes";

/**
 * A willing creature touched gains two arcane arms and advantage on Strength (Athletics) checks while
 * the spell lasts. Wielding with the extra arms and the bonus action melee attack are left to the
 * table.
 */
export default class Polybrachia extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        target: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          special: "A willing creature you touch",
          override: true,
        }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Polybrachia",
        options: {
          description: "Two extra arms that can wield weapons and shields and perform somatic components. Advantage on Strength (Athletics) checks, and a bonus action melee attack with a weapon held in the extra arms.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.advantageSkillChange("ath"),
        ],
      },
    ];
  }

}
