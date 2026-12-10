import DDBEnricherData from "../../data/DDBEnricherData";
import { durationPatch } from "../../data/ActivityShapes";

export default class AdventurersAtlas extends DDBEnricherData {
  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Create Magical Map",
      // "Whenever you finish a Long Rest while holding Cartographer's Tools"
      activationType: "longRest",
      targetType: "creature",
      addItemConsume: true,
      data: {
        sort: 2,
        duration: durationPatch({ units: "perm" }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Adventurer's Atlas Initiative Bonus",
        activitiesMatch: ["Create Magical Map"],
        changes: [
          DDBEnricherData.ChangeHelper.unsignedAddChange("1d4", 20, "system.attributes.init.roll.bonus"),
        ],
      },
      {
        name: "Adventurer's Atlas Initiative Bonus",
        changes: [
          DDBEnricherData.ChangeHelper.unsignedAddChange("1d4", 20, "system.attributes.init.roll.bonus"),
        ],
        options: {
          transfer: true,
        },
        activitiesMatch: ["Not real"],
        data: {
          _id: "ddbAtlasInitBonu",
        },
      },
      {
        name: "Magical Map",
        type: "enchant",
        changes: [
          DDBEnricherData.ChangeHelper.overrideChange("Magical Map", 20, "name"),
          DDBEnricherData.ChangeHelper.overrideChange("icons/sundries/scrolls/scroll-bound-green.webp", 20, "img"),
        ],
        activitiesMatch: ["Create Magical Map (Enchantment)"],
        data: {
          flags: {
            ddbimporter: {
              effectIdLevel: {
                min: null,
                max: 14,
              },
              activityRiders: [],
              effectRiders: ["ddbAtlasInitBonu"],
            },
          },
        },
      },
      {
        name: "Magical Map",
        type: "enchant",
        changes: [
          DDBEnricherData.ChangeHelper.overrideChange("Magical Map", 20, "name"),
          DDBEnricherData.ChangeHelper.overrideChange("icons/sundries/scrolls/scroll-bound-green.webp", 20, "img"),
        ],
        activitiesMatch: ["Create Magical Map (Enchantment)"],
        data: {
          flags: {
            ddbimporter: {
              effectIdLevel: {
                min: 15,
                max: null,
              },
              activityRiders: ["ddbEnchantSafeHa", "ddbEnchantUnerPa"],
              effectRiders: ["ddbAtlasInitBonu"],
            },
          },
        },
      },
    ];
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const results: IDDBAdditionalActivity[] = [
      {
        init: {
          name: "Superior Atlas: Safe Haven",
          type: DDBEnricherData.ACTIVITY_TYPES.HEAL,
        },
        build: {
          generateHealing: true,
          generateRange: false,
          generateActivation: true,
          generateTarget: true,
        },
        overrides: {
          // described under Superior Atlas, not this feature
          useActivitySnippet: { feature: "Superior Atlas", section: "Safe Haven" },
          activationType: "special",
          targetType: "self",
          noConsumeTargets: true,
          activationCondition: "You get reduced to 0 HP, and are not dead",
          data: {
            sort: 3,
            healing: DDBEnricherData.basicDamagePart({
              customFormula: `@classes.${this.classIdentifier("Artificer")}.levels * 2`,
              types: ["healing"],
            }),
            consumption: {
              scaling: {
                allowed: true,
                max: "20",
              },
              spellSlot: true,
              targets: [],
            },
            visibility: {
              identifier: this.classIdentifier("Artificer"),
              level: {
                min: 15,
                max: null,
              },
            },
          },
        },
      },
      {
        init: {
          name: "Superior Atlas: Unerring Path",
          type: DDBEnricherData.ACTIVITY_TYPES.CAST,
        },
        build: {
          generateCast: true,
          generateRange: false,
          generateActivation: false,
          generateTarget: false,
        },
        overrides: {
          // described under Superior Atlas, not this feature
          useActivitySnippet: { feature: "Superior Atlas", section: "Unerring Path" },
          activationType: "special",
          targetType: "self",
          addActivityConsume: true,
          noConsumeTargets: true,
          addSpellUuid: "Find the Path",
          data: {
            sort: 4,
            visibility: {
              identifier: this.classIdentifier("Artificer"),
              level: {
                min: 15,
                max: null,
              },
            },
            spell: {
              spellbook: true,
            },
            uses: {
              max: "1",
              spent: 0,
              recovery: [{ period: "lr", type: "recoverAll", formula: undefined }],
            },
          },
        },
      },
    ];
    results.push(...this._getEnchantActivities());
    return results;
  }

  _getEnchantActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Create Magical Map (Enchantment)",
          type: DDBEnricherData.ACTIVITY_TYPES.ENCHANT,
        },
        build: {
          generateTarget: true,
          generateActivation: true,
          activationOverride: {
            type: "longRest",
          },
          targetOverride: {
            affects: {
              type: "object",
            },
          },
        },
        overrides: {
          addItemConsume: true,
          data: {
            sort: 1,
            midiProperties: {
              triggeredActivityId: "none",
              triggeredActivityTargets: "targets",
              triggeredActivityRollAs: "self",
              forceDialog: false,
              confirmTargets: "never",
            },
            restrictions: {
              allowMagical: true,
            },
          },
        },
      },
      {
        init: {
          name: "Superior Atlas: Safe Haven",
          type: DDBEnricherData.ACTIVITY_TYPES.HEAL,
        },
        build: {
          generateHealing: true,
          generateRange: false,
          generateActivation: true,
          generateTarget: true,
        },
        overrides: {
          // described under Superior Atlas, not this feature
          useActivitySnippet: { feature: "Superior Atlas", section: "Safe Haven" },
          id: "ddbEnchantSafeHa",
          activationType: "special",
          targetType: "self",
          activationCondition: "You get reduced to 0 HP, and are not dead",
          noConsumeTargets: true,
          data: {
            healing: DDBEnricherData.basicDamagePart({
              customFormula: "@scaling *2", // "@classes.artificer.levels * 2",
              types: ["healing"],
            }),
            consumption: {
              scaling: {
                allowed: true,
                max: "20",
              },
              spellSlot: true,
              targets: [],
            },
          },
        },
      },
      {
        init: {
          name: "Superior Atlas: Unerring Path",
          type: DDBEnricherData.ACTIVITY_TYPES.CAST,
        },
        build: {
          generateCast: true,
          generateRange: false,
          generateActivation: false,
          generateTarget: false,
        },
        overrides: {
          // described under Superior Atlas, not this feature
          useActivitySnippet: { feature: "Superior Atlas", section: "Unerring Path" },
          id: "ddbEnchantUnerPa",
          activationType: "special",
          targetType: "self",
          addActivityConsume: true,
          noConsumeTargets: true,
          addSpellUuid: "Find the Path",
          data: {
            spell: {
              spellbook: true,
            },
            uses: {
              max: "1",
              spent: 0,
              recovery: [{ period: "lr", type: "recoverAll", formula: undefined }],
            },
          },
        },
      },
    ];
  }
}
