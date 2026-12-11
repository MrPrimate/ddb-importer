import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activationPatch, activitySave, rangePatch, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Nothing is rolled as the spell is cast. "Cast" places DDB's 20-foot sphere, a fixed area, and
 * the region fires "Ongoing Save" only when a creature starts its turn inside: both printings
 * trigger on turn start alone, so entering the cloud does nothing and nothing branches on the
 * printing. It fires for any creature, once per turn, and deals no damage. A failed 2024 save
 * poisons until the end of that turn; losing the action on a failed 2014 save, and creatures that
 * need not breathe, are left to the table.
 */
export default class StinkingCloud extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      // the Poisoned effect follows a failed Ongoing Save, not the casting that places the area
      noeffect: true,
      data: {
        behaviors: [
          DDBEnricherData.BehaviorHelper.activity({
            events: ["tokenTurnStart"],
            activityName: "Ongoing Save",
          }),
        ],
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Ongoing Save",
        type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        activation: activationPatch({
          type: "special",
          condition: "Starts its turn in the cloud",
        }),
        target: targetPatch({
          type: "creature",
          count: "1",
          template: templatePatch(),
          override: true,
        }),
        build: {
          generateSave: true,
          saveOverride: activitySave({
            ability: ["con"],
            calculation: "spellcasting",
          }),
        },
        overrides: {
          data: {
            range: rangePatch({ units: "spec", override: true }),
          },
        },
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return !this.is2014;
  }

  override get effects(): IDDBEffectHint[] {
    if (this.is2014) return [];
    return [
      {
        name: "Stinking Cloud: Poisoned",
        activityMatch: "Ongoing Save",
        statuses: ["Poisoned"],
        options: {
          transfer: false,
          durationSeconds: null,
          expiry: "turnEnd",
          description: "Poisoned until the end of the current turn.",
        },
      },
    ];
  }

}
