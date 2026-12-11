import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation } from "../data/ActivityShapes";

/**
 * Can'trip tangles the Weave around the target until the start of the caster's next turn. Each
 * time it tries to cast a spell the cantrip inhibits (cantrips, then up to 1st, 2nd and 3rd level at
 * character levels 5, 11 and 17) it makes a spellcasting ability check against the caster's spell
 * save DC or wastes its action. The marker carries the reminder. Spellcasting Check sets only the
 * DC: the check uses the target's own spellcasting ability, which an activity on the caster's spell
 * cannot name (`spellcasting` would resolve to the caster's). With no ability the card has no roll
 * button, so its flavour names the check and the DC.
 */
export default class Cantrip extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Spellcasting Check",
        type: DDBEnricherData.ACTIVITY_TYPES.CHECK,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "The target tries to cast an inhibited spell; a failure wastes its action",
        }),
        overrides: {
          data: { description: { chatFlavor: "The target makes an ability check with its own spellcasting ability against your spell save DC; on a failure it wastes its action." } },
        },
        build: {
          noeffect: true,
          generateCheck: true,
          checkOverride: {
            associated: [],
            ability: "",
            dc: { calculation: "spellcasting", formula: "" },
          },
        },
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Can'trip: Tangled Weave",
        activityTypesMatch: [DDBEnricherData.ACTIVITY_TYPES.UTILITY],
        options: {
          expiry: "sourceStart",
          description: "Until the start of the caster's next turn, each time you try to cast a cantrip (or, from the caster's 5th, 11th and 17th levels, a spell of up to 1st, 2nd or 3rd level) you must succeed on a spellcasting ability check against the caster's spell save DC or waste your action, but not a spell slot. The spell ends if you move out of its range.",
        },
      },
    ];
  }

}
