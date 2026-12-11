import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation } from "../data/ActivityShapes";

/**
 * The cast rolls the smite's damage on the hit, as the other smites, and it can crit. Broken
 * concentration and spells of 3rd level or lower ending are resolved by hand; each spell of 4th
 * level or higher gets a spellcasting ability check, as official 2014 Dispel Magic, whose DC
 * (10 + that spell's level) is set per spell.
 */
export default class SupernalSmite extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      allowCritical: true,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Spell Check",
        type: DDBEnricherData.ACTIVITY_TYPES.CHECK,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "For each spell of 4th level or higher on the target: DC 10 + that spell's level",
        }),
        target: null,
        build: {
          generateCheck: true,
          generateRange: false,
          checkOverride: { ability: "spellcasting", associated: [], dc: { calculation: "", formula: "" } },
        },
        overrides: {
          noeffect: true,
          noTemplate: true,
        },
      }),
    ];
  }

}
