import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation } from "../data/ActivityShapes";

/**
 * While the spell lasts, each time the target tries to cast a spell of this spell's level or lower
 * it makes a spellcasting ability check against the caster's spell save DC or wastes its action.
 * The marker carries the reminder. Spellcasting Check sets only the DC: the check uses the target's
 * own spellcasting ability, which an activity on the caster's spell cannot name (`spellcasting`
 * would resolve to the caster's), so the card's flavour names the check and the DC.
 */
export default class Cannotrip extends DDBEnricherData {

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
          condition: "The target tries to cast an inhibited spell; a failure wastes its action",
        }),
        overrides: {
          data: {
            sort: 2,
            description: { chatFlavor: "The target makes an ability check with its own spellcasting ability against your spell save DC; on a failure it wastes its action, but not its spell slot." },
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
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Cannotrip: Inhibited",
        activityMatch: "Cast",
        options: {
          expiry: null,
          description: "Each time you try to cast a spell of a level no higher than this spell's slot level, you must succeed on a spellcasting ability check against the caster's spell save DC or waste your action, but not the spell slot.",
        },
      },
    ];
  }

}
