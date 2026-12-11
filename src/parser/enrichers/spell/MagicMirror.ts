import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation } from "../data/ActivityShapes";

/**
 * The reaction redirects a spell of 5th level or lower outright; against a higher-level spell the
 * caster makes a spellcasting ability check against DC 10 + that spell's level, so the slot-free
 * check activity leaves the DC to the table. Midi cannot redirect a spell, so its reaction prompt
 * stays manual.
 */
export default class MagicMirror extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Redirect Spell",
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Redirect Check (6th Level or Higher)",
        type: DDBEnricherData.ACTIVITY_TYPES.CHECK,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "The triggering spell is 6th level or higher (DC 10 + its level)",
        }),
        target: null,
        overrides: {
          data: {
            check: {
              associated: [],
              ability: "spellcasting",
              dc: {
                calculation: "",
                formula: "",
              },
            },
          },
        },
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      midiManualReaction: true,
    };
  }

}
