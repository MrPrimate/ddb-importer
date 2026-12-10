import DDBEnricherData from "../../data/DDBEnricherData";
import { durationPatch } from "../../data/ActivityShapes";

/**
 * Trapper ranger, "Set Trap: Miasma (Magical)". Split into two steps:
 * - "Create Magical Trap" (the parsed activity, keeps its itemUses consumption)
 *   places a plain 5x5 ft template marking the untriggered trap - no behaviors.
 * - "Trigger Magical Trap" (no consumption) places the 20-foot sphere of gas centred on the trap
 *   whose region fires the parsed "Activate Miasma" save on enter/turn start:
 *   3d6 poison half on success, poisoned until the start of its next turn on a
 *   failure. The gas lasts 1 minute.
 */
export default class SetTrapMiasma extends DDBEnricherData {

  /**
   * The trap sub-feature may parse with no activity of its own (Snapfrost, Bear
   * Trap), so the placer is forced. The trigger region fires the trap's own
   * class action by name, so that action is pulled onto this document.
   */
  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Create Magical Trap",
      useActivitySnippet: true,
      addItemConsume: true,
      data: {
        target: {
          override: true,
          affects: {},
          template: {
            count: "1",
            contiguous: false,
            type: "square",
            size: "5",
            units: "ft",
          },
        },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        action: {
          name: "Activate Miasma",
          type: "class",
        },
      },
      {
        init: {
          name: "Trigger Magical Trap",
          type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        },
        build: {
          generateActivation: true,
          generateConsumption: false,
          generateTarget: true,
          noSpellslot: true,
          activationOverride: {
            type: "special",
            condition: "The trap is triggered",
          },
          targetOverride: {
            override: true,
            affects: {
              type: "creature",
            },
            // "a 20-foot-radius sphere centred on the trap": fixed where the trap is, not an emanation
            // following whoever was clicked
            template: {
              count: "1",
              contiguous: false,
              type: "sphere",
              size: "20",
              units: "ft",
            },
          },
        },
        overrides: {
          data: {
            duration: durationPatch({ units: "minute", value: "1", override: true }),
            behaviors: [
              DDBEnricherData.BehaviorHelper.activity({
                events: ["tokenEnter", "tokenTurnStart"],
                enterOn: "movement",
                activityName: "Activate Miasma",
              }),
            ],
          },
        },
      },
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Miasma Poison",
        activityMatch: "Activate Miasma",
        statuses: ["Poisoned"],
        // "poisoned until the start of its next turn"
        options: {
          expiry: "targetStart",
          description: "Poisoned until the start of its next turn; disadvantage on saving throws to maintain concentration while poisoned this way.",
        },
      },
    ];
  }

}
