import DDBEnricherData from "../data/DDBEnricherData";
import { damagePatch } from "../data/ActivityShapes";

/**
 * Obojima Nakudama's Toxin Bloodline, the "Glob of Poison" DDB action: up to proficiency bonus
 * creatures within 30 feet make a Constitution save or take 1d8 + proficiency bonus poison damage,
 * half on a success. DDB sends the bonus as a flat number for the current level and one target.
 */
export default class GlobOfPoison extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      targetType: "creature",
      targetCount: "@prof",
      removeDamageParts: true,
      damageParts: [
        DDBEnricherData.basicDamagePart({ number: 1, denomination: 8, bonus: "@prof", type: "poison" }),
      ],
      data: {
        damage: damagePatch({ onSave: "half" }),
      },
    };
  }

}
