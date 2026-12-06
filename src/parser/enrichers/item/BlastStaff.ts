import DDBEnricherData from "../data/DDBEnricherData";
import SiegeArtillery from "./_SiegeArtillery";

/**
 * Blast Staff (Exploring Eberron), a Siege Staff model: the release bombards a 60-foot-radius sphere
 * within 300 feet (long range 1,200) with a Dexterity save against your spell save DC for 2d8 force,
 * half on a success. DDB's parse made it a melee weapon attack.
 */
export default class BlastStaff extends SiegeArtillery {

  override get artilleryRange(): { value: string; long: string } {
    return { value: "300", long: "1200" };
  }

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Release",
      activationType: "action",
      activationCondition: `${SiegeArtillery.ACTIVATION}. ${this.rangeNote}`,
      overrideActivation: true,
      data: {
        ...this.releaseRange,
        save: { ability: ["dex"], dc: { calculation: "spellcasting", formula: "" } },
        damage: {
          onSave: "half",
          includeBase: false,
          parts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 8, types: ["force"] })],
        },
        target: {
          override: true,
          affects: { type: "creature", count: "", choice: false, special: "" },
          template: { type: "sphere", size: "60", units: "ft", count: "", contiguous: false },
        },
      },
    };
  }

}
