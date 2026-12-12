import DDBEnricherData from "../data/DDBEnricherData";
import { damagePatch, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * DDB rolled one 2d4 with no modifier. Each comet deals 2d4 plus the spellcasting modifier as Force
 * damage, three comets and one more per slot level above 1st, aimed at one creature or several (the
 * official Magic Missile target count). The 10-foot push and the Contamination Level the caster
 * gains are left to the table.
 */
export default class CometShards extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        damage: damagePatch({
          parts: [
            DDBEnricherData.basicDamagePart({ number: 2, denomination: 4, bonus: "@mod", type: "force", scalingMode: "none", scalingNumber: null }),
          ],
        }),
        target: targetPatch({
          override: true,
          count: "2 + @item.level",
          type: "creature",
          choice: false,
          special: "One comet per target; several can strike the same creature",
          template: templatePatch(),
        }),
      },
    };
  }

}
