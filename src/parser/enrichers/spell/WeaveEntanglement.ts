import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, activityRoll } from "../data/ActivityShapes";

/** The table rolls target nothing, so they place no copy of the spell's area. */
const NO_TARGET: I5eActivityTarget = { override: true, affects: {}, template: {} };

/**
 * The tangled area makes each creature casting a spell of 1st level or higher in it make an ability
 * check with its spellcasting ability against the caster's spell save DC, the slot-free
 * Spellcasting Check. That sets only the DC (the ability is the caster in the area's own, which
 * `spellcasting` on this spell would make the caster's), so the card's flavour names the check. A
 * failure rolls the d10 table (Wild Weave), and at initiative count 20 each ongoing effect ends on
 * a d20 of 11 or higher (Effect Ends Roll).
 */
export default class WeaveEntanglement extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: { sort: 1 },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Spellcasting Check",
        type: DDBEnricherData.ACTIVITY_TYPES.CHECK,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "A creature in the area tries to cast a spell of 1st level or higher",
        }),
        overrides: {
          data: {
            sort: 2,
            description: { chatFlavor: "The creature casting the spell makes an ability check with its own spellcasting ability against your spell save DC; on a failure its spell is still cast and the d10 table adds an effect." },
          },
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
      slotFreeActivity({
        name: "Wild Weave",
        type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        activation: activityActivation({ type: "special", value: 1, condition: "The Spellcasting Check fails" }),
        target: NO_TARGET,
        build: {
          generateRoll: true,
          rollOverride: activityRoll({ formula: "1d10", name: "Additional Effect (d10 table)" }),
        },
        overrides: { data: { sort: 3 } },
      }),
      slotFreeActivity({
        name: "Effect Ends Roll",
        type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "At initiative count 20 of each round, for each ongoing additional effect",
        }),
        target: NO_TARGET,
        build: {
          generateRoll: true,
          rollOverride: activityRoll({ formula: "1d20", name: "Effect Ends (11 or higher)" }),
        },
        overrides: { data: { sort: 4 } },
      }),
    ];
  }

}
