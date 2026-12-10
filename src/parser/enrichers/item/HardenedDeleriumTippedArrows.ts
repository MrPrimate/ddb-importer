import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Hardened Delerium-tipped Arrows (Dungeons of Drakkenheim): a creature hit by a ranged attack
 * using one takes an extra 3d6 necrotic either way, and makes a DC 15 Constitution save or gains a
 * level of contamination (tracked by hand). The tip then crumbles and the arrow is nonmagical. The
 * 3d6 is the ammunition's own damage, which dnd5e adds to the attack, so the tip is only the save.
 */
export default class HardenedDeleriumTippedArrows extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Delerium Tip",
      activationType: "special",
      activationCondition: "A creature hit by a ranged attack using this arrow saves; a failed save gives one level of contamination. The tip then crumbles and the arrow becomes nonmagical",
      targetType: "creature",
      targetCount: 1,
      overrideTarget: true,
      overrideRange: true,
      noTemplate: true,
      noConsumeTargets: true,
      removeDamageParts: true,
      data: {
        range: { value: null, units: "spec", special: "The creature hit", override: true },
        duration: instantDuration(),
      },
    };
  }

}
