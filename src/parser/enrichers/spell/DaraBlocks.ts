import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { targetPatch } from "../data/ActivityShapes";

/** A creature can use its action on a Strength check against the spell save DC to move a fixed block up to 10 feet (Move Block, slot-free). */
export default class DaraBlocks extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Move Block",
        type: DDBEnricherData.ACTIVITY_TYPES.CHECK,
        activation: { type: "action", value: 1, condition: "A creature tries to move a fixed block" },
        target: targetPatch({ type: "creature", count: "1", choice: false, special: "", template: {}, override: true }),
        build: {
          noeffect: true,
          generateCheck: true,
          checkOverride: { associated: [], ability: "str", dc: { calculation: "spellcasting", formula: "" } },
        },
      }),
    ];
  }

}
