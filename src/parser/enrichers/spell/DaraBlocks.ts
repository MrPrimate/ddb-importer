import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";

/** A creature can use its action on a Strength check against the spell save DC to move a fixed block up to 10 feet (Move Block, slot-free). */
export default class DaraBlocks extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Move Block",
        type: DDBEnricherData.ACTIVITY_TYPES.CHECK,
        activation: { type: "action", value: 1, condition: "A creature tries to move a fixed block" },
        target: { override: true, affects: { count: "1", type: "creature", choice: false, special: "" }, template: {} },
        build: {
          noeffect: true,
          generateCheck: true,
          checkOverride: { associated: [], ability: "str", dc: { calculation: "spellcasting", formula: "" } },
        },
      }),
    ];
  }

}
