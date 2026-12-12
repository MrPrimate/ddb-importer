import DDBEnricherData from "../data/DDBEnricherData";
import SiegeArtillery from "./_SiegeArtillery";
import { damagePatch, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Force Staff (Exploring Eberron), a Siege Staff model: the release is a focused blast against one
 * target within 600 feet (long range 2,400) for 8d10 force. The text gives no attack roll or save,
 * so it is a damage activity; DDB's parse made it a melee weapon attack.
 */
export default class ForceStaff extends SiegeArtillery {

  override get artilleryRange(): { value: string; long: string } {
    return { value: "600", long: "2400" };
  }

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.DAMAGE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Release",
      activationType: "action",
      activationCondition: `${SiegeArtillery.ACTIVATION}. ${this.rangeNote}. Used against fortifications, warforged titans and airships`,
      overrideActivation: true,
      noTemplate: true,
      data: {
        ...this.releaseRange,
        damage: damagePatch({
          includeBase: false,
          parts: [DDBEnricherData.basicDamagePart({ number: 8, denomination: 10, types: ["force"] })],
        }),
        target: targetPatch({
          override: true,
          // fortifications, titans and airships as well as creatures
          type: "creatureOrObject",
          count: "1",
          choice: false,
          special: "",
          template: templatePatch({ type: "", size: "", units: "ft", count: "", contiguous: false }),
        }),
      },
    };
  }

}
