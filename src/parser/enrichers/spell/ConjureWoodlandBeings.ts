import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { durationPatch } from "../data/ActivityShapes";

export default class ConjureWoodlandBeings extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return this.is2014 ? null : DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData | null {
    if (this.is2014) return null;
    return {
      name: "Cast",
      targetType: "self",
      data: {
        behaviors: [
          DDBEnricherData.BehaviorHelper.activity({
            events: ["tokenEnter", "tokenTurnEnd"],
            enterOn: "any",
            excludeSelf: true,
            activityId: "ddbConjWoodBeSav",
          }),
        ],
        midiProperties: {
          autoTargetAction: "none",
          triggeredActivityId: "none",
          triggeredActivityTargets: "targets",
          triggeredActivityRollAs: "self",
          forceDialog: false,
          confirmTargets: "never",
        },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] | null {
    if (this.is2014) return null;
    return [
      {
        init: {
          name: "Save vs Damage",
          type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        },
        build: {
          generateDamage: true,
          generateSave: true,
          generateDuration: true,
          generateActivation: true,
          generateTarget: true,
          generateRange: true,
          noSpellslot: true,
          noeffect: true,
          activationOverride: {
            type: "special",
            condition: "Enters or ends turn in emanation (1/turn only)",
          },
          durationOverride: durationPatch({ units: "inst", concentration: false }),
          rangeOverride: {
            value: "10",
            units: "ft",
          },
        },
        overrides: {
          id: "ddbConjWoodBeSav",
          targetType: "creature",
          overrideTemplate: true,
          noTemplate: true,
          data: {
            midiProperties: {
              autoTargetAction: "none",
              triggeredActivityId: "none",
              triggeredActivityTargets: "targets",
              forceDialog: false,
              confirmTargets: "never",
            },
          },
        },
      },
      // "you can take the Disengage action as a Bonus Action for the spell's duration"
      slotFreeActivity({
        name: "Disengage",
        type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        activation: { type: "bonus", condition: "" },
        target: null,
        build: {
          generateTarget: true,
          noeffect: true,
        },
        overrides: {
          targetType: "self",
          overrideTarget: true,
          noTemplate: true,
        },
      }),
    ];
  }

  override get override(): IDDBOverrideData | null {
    if (this.is2014) return null;
    return {
      data: {
        system: {
          target: {
            template: {
              type: "radius",
            },
          },
        },
        "midi-qol": {
          autoTarget: "none",
        },
      },
    };
  }
}
