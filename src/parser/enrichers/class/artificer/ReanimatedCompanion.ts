import DDBEnricherData from "../../data/DDBEnricherData";
import { limitedUses } from "../../data/ActivityShapes";

export default class ReanimatedCompanion extends DDBEnricherData {

  // the options are modelled on this feature, so DDB's options are not built as documents
  override get noChoiceBuild(): boolean {
    return true;
  }

  // Improved Reanimation (level 9): necrotic damage dealt by the companion ignores Resistance
  override get effects(): IDDBEffectHint[] {
    return DDBEnricherData.damageRuleEffect(
      "Improved Reanimation",
      DDBEnricherData.ChangeHelper.ignoreResistanceChanges("necrotic"),
      { summon: { activities: ["Summon Reanimated Companion"], minLevel: 9 } },
    );
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Summon Reanimated Companion",
      targetType: "self",
      noConsumeTargets: true,
      noTemplate: true,
      data: {
        bonuses: {
          "ac": "@abilities.int.mod",
          "hp": `@classes.${this.classIdentifier("Artificer")}.levels * 5`,
          "attackDamage": "@abilities.int.mod",
        },
        visibility: {
          identifier: this.classIdentifier("Artificer"),
          level: {
            min: null,
            max: 8,
          },
        },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        duplicate: true,
        overrides: {
          data: {
            bonuses: {
              "ac": "@abilities.int.mod",
              "hp": `@classes.${this.classIdentifier("Artificer")}.levels * 5`,
              "attackDamage": "@abilities.int.mod",
              "saveDamage": "2d4",
            },
            creatureSizes: ["med", "lg"],
            visibility: {
              identifier: this.classIdentifier("Artificer"),
              level: {
                min: 9,
                max: null,
              },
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
                target: "1",
                scaling: { mode: "level", formula: "" },
              },
            ],
            // a spell slot of any level
            scaling: { allowed: true, max: "9" },
          },
        },
      },
    ];
  }

  // DDB ships no action (and so no limited use) for this feature; the activities consume item uses, which need a max
  override get override(): IDDBOverrideData {
    return {
      uses: limitedUses({ max: "1", spent: null, period: "lr" }),
    };
  }

}
