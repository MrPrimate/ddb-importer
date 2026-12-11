import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { actionActivation } from "../data/ActivityShapes";

/**
 * A failed Dexterity save (10d8 Bludgeoning, half on a success) buries the creature: Prone and
 * Restrained in one effect with no timer (DDB made two timed ones), until it frees itself with
 * the slot-free Dig Free, an action's Strength (Athletics) check against the spell DC.
 */
export default class RocksFall extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: { sort: 1 },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Dig Free",
        type: DDBEnricherData.ACTIVITY_TYPES.CHECK,
        activation: actionActivation("A buried creature; a success frees it"),
        build: {
          noeffect: true,
          generateCheck: true,
          checkOverride: { associated: ["ath"], ability: "str", dc: { calculation: "spellcasting", formula: "" } },
        },
        overrides: { data: { sort: 2 } },
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Rocks Fall: Buried",
        activityMatch: "Cast",
        statuses: ["Prone", "Restrained"],
        options: {
          durationSeconds: null,
          expiry: null,
          description: "You are buried under rubble: Prone and Restrained. As an action you can make a Strength (Athletics) check against the caster's spell save DC, freeing yourself on a success.",
        },
      },
    ];
  }

}
