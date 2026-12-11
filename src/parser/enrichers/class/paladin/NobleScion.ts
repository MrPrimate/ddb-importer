import DDBEnricherData from "../../data/DDBEnricherData";
import { limitedUses } from "../../data/ActivityShapes";

export default class NobleScion extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Activate Noble Scion",
      useActivitySnippet: true,
      addItemConsume: true,
      targetType: "self",
      activationType: "bonus",
      noTemplate: true,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Minor Wish",
          type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        },
        build: {
          generateTarget: true,
          generateConsumption: false,
          generateActivation: true,
          generateUtility: true,
        },
        overrides: {
          targetType: "ally",
          data: {
            range: {
              value: `@scale.${this.classIdentifier("Paladin")}.aura-of-protection`,
              long: null,
              units: "ft",
            },
          },
        },
      },
      {
        init: {
          name: "Spend Spell Slot to Restore Use",
          type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        },
        build: {
          generateConsumption: true,
          generateTarget: true,
          generateActivation: true,
          generateUtility: true,
          activationOverride: {
            type: "none",
            value: null,
            condition: "",
          },
          consumptionOverride: {
            scaling: { allowed: true, max: "5" },
            targets: [
              {
                type: "itemUses",
                target: "",
                value: -1,
                scaling: { mode: "", formula: "" },
              },
              {
                type: "spellSlots",
                value: "1",
                target: "5",
                scaling: { mode: "level", formula: "" },
              },
            ],
          },
        },
      },
    ];
  }


  override get effects(): IDDBEffectHint[] {
    return [{
      options: {
        durationSeconds: 600,
      },
      changes: [
        DDBEnricherData.ChangeHelper.upgradeChange("60", 2, "system.attributes.movement.speeds.fly"),
        DDBEnricherData.ChangeHelper.upgradeChange("true", 2, "system.attributes.movement.hover"),
      ],
    }];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  // DDB ships no action (and so no limited use) for this feature; the activities consume item uses, which need a max
  override get override(): IDDBOverrideData {
    return {
      uses: limitedUses({ max: "1", spent: null, period: "lr" }),
    };
  }

}
