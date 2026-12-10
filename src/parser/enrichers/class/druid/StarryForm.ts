import { utils } from "../../../../lib/_module";
import DDBEnricherData from "../../data/DDBEnricherData";
import { durationPatch } from "../../data/ActivityShapes";

export default class StarryForm extends DDBEnricherData {
  // the options are modelled on this feature, so DDB's options are not built as documents
  override get noChoiceBuild(): boolean {
    return true;
  }

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.ENCHANT;
  }

  override get activity(): IDDBActivityData {
    return {
      noTemplate: true,
      targetType: "self",
      activationType: "bonus",
      name: "Assume Starry Form",
      useActivitySnippet: true,
      id: utils.namedIDStub("assume", { prefix: "starry", postfix: "core" }),
      data: {
        enchant: {
          self: true,
        },
        duration: durationPatch({ units: "minute", value: "10" }),
      },
    };
  }

  /**
   * The Stars subclass identifier. Named by the 2014 "Circle of Stars", which is `stars-circle` on a
   * 2014 Druid (as Tasha's names it) and `circle-stars` on a 2024 one, the same as the PHB's
   * "Circle of the Stars".
   */
  get starsIdentifier(): string {
    return this.subclassIdentifier("Circle of Stars");
  }

  get starForms(): string[] {
    return ["Archer", "Chalice", "Dragon"];
  }

  formActivityName(formType: string) {
    if (formType === "Archer") {
      return "Archer Attack";
    }
    if (formType === "Chalice") {
      return "Chalice Healing";
    }
    if (formType === "Dragon") {
      return "Dragon Constitution";
    }
    return "Unknown";
  }

  get formActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: this.formActivityName("Archer"),
          type: DDBEnricherData.ACTIVITY_TYPES.ATTACK,
        },
        build: {
          generateAttack: true,
          generateConsumption: false,
          generateTarget: true,
          generateDamage: true,
          attackOverride: {
            ability: "spellcasting",
            type: {
              classification: "spell",
              value: "ranged",
            },
          },
          damageParts: [
            DDBEnricherData.basicDamagePart({
              customFormula: `@scale.${this.starsIdentifier}.die + @abilities.wis.mod`,
              type: "radiant",
            }),
          ],
          targetOverride: {
            affects: {
              count: "1",
              type: "creature",
            },
          },
          rangeOverride: {
            value: "60",
            units: "ft",
          },
          activationOverride: {
            type: "bonus",
            value: 1,
            condition: "",
          },
        },
        overrides: {
          id: utils.namedIDStub("Archer", { prefix: "form", postfix: "" }),
        },
      },
      {
        init: {
          name: this.formActivityName("Chalice"),
          type: DDBEnricherData.ACTIVITY_TYPES.HEAL,
        },
        build: {
          generateAttack: false,
          generateConsumption: false,
          generateTarget: true,
          generateDamage: false,
          generateHealing: true,
          healingPart: DDBEnricherData.basicDamagePart({
            customFormula: `@scale.${this.starsIdentifier}.die + @abilities.wis.mod`,
            type: "healing",
          }),
          targetOverride: {
            affects: {
              count: "1",
              type: "creature",
            },
          },
          rangeOverride: {
            value: "30",
            units: "ft",
          },
          activationOverride: {
            type: "bonus",
            value: 1,
            condition: "",
          },
        },
        overrides: {
          id: utils.namedIDStub("Chalice", { prefix: "form", postfix: "" }),
        },
      },
      {
        init: {
          name: "Twinkling Constellations (Change Form)",
          type: DDBEnricherData.ACTIVITY_TYPES.FORWARD,
        },
        build: {
          targetOverride: {
            affects: {
              count: "1",
              type: "self",
            },
          },
          rangeOverride: {
            units: "self",
          },
          activationOverride: {
            type: "turnStart",
            value: 1,
            condition: "Start of each turn",
          },
        },
        overrides: {
          noTemplate: true,
          targetType: "self",
          noConsumeTargets: true,
          id: utils.namedIDStub("Twinkling", { prefix: "act", postfix: "" }),
          data: {
            activity: {
              id: utils.namedIDStub("assume", { prefix: "starry", postfix: "core" }),
            },
            midiProperties: {
              confirmTargets: "default",
            },
          },
        },
      },

    ];
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      ...this.formActivities,
    ];
  }

  get enchantEffects(): IDDBEffectHint[] {
    const results: IDDBEffectHint[] = [];

    for (const formType of this.starForms) {
      [
        { min: null, max: 9 },
        { min: 10, max: 13 },
        { min: 14, max: null },
      ].forEach((data) => {
        let activityRiders: string[] = [];
        if (formType === "Archer") {
          activityRiders = [
            utils.namedIDStub("Archer", { prefix: "form", postfix: "" }),
          ];
        }
        if (formType === "Chalice") {
          activityRiders = [
            utils.namedIDStub("Chalice", { prefix: "form", postfix: "" }),
          ];
        }
        if (data.min && data.min >= 10) {
          activityRiders.push(
            utils.namedIDStub("Twinkling", { prefix: "act", postfix: "" }),
          );
        }
        const effect: IDDBEffectHint = {
          // name: `Type: ${formType} (${data.min !== null ? data.min : "1"}-${data.max !== null ? data.max : "20"})`,
          name: formType,
          type: "enchant",
          changes: [
            DDBEnricherData.ChangeHelper.overrideChange(`Active: ${formType}`, 20, "activities[enchant].name"),
          ],
          activityMatch: "Assume Starry Form",
          data: {
            _id: utils.namedIDStub(formType, { prefix: "choice", postfix: `ef${data.min !== null ? data.min : "1"}` }),
            duration: {
              value: 600,
              units: "seconds",
            },
            flags: {
              ddbimporter: {
                activityRiders,
                effectRiders: [utils.namedIDStub(formType, { prefix: "ef", postfix: `${data.min !== null ? data.min : "1"}` })],
                effectIdLevel: {
                  min: data.min,
                  max: data.max,
                },
              },
            },
          },
        };
        results.push(effect);
      });
    }
    return results;
  }

  get formEffects(): IDDBEffectHint[] {
    const results: IDDBEffectHint[] = [];

    const lightChanges = [
      DDBEnricherData.ChangeHelper.upgradeChange("20", 20, "token.light.dim"),
      DDBEnricherData.ChangeHelper.upgradeChange("10", 20, "token.light.bright"),
      DDBEnricherData.ChangeHelper.overrideChange("#f3f5e5", 20, "token.light.color"),
      DDBEnricherData.ChangeHelper.overrideChange("0.35", 20, "token.light.alpha"),
      DDBEnricherData.ChangeHelper.overrideChange("5", 20, "token.light.animation.intensity"),
      DDBEnricherData.ChangeHelper.overrideChange("starlight", 20, "token.light.animation.type"),
      DDBEnricherData.ChangeHelper.overrideChange("5", 20, "token.light.animation.speed"),
    ];

    for (const formType of this.starForms) {
      [
        { min: null, max: 9 },
        { min: 10, max: 13 },
        { min: 14, max: null },
      ].forEach((data) => {
        const changes = [...lightChanges];
        if (formType === "Dragon") {
          changes.push(
            DDBEnricherData.ChangeHelper.upgradeChange("10", 10, "system.attributes.concentration.roll.min"),
          );
        }
        if (data.min && data.min >= 10 && formType === "Dragon") {
          changes.push(
            DDBEnricherData.ChangeHelper.upgradeChange("20", 20, "system.attributes.movement.speeds.fly"),
            DDBEnricherData.ChangeHelper.upgradeChange("true", 20, "system.attributes.movement.hover"),
          );
        }
        if (data.min && data.min >= 14) {
          changes.push(
            DDBEnricherData.ChangeHelper.damageResistanceChange("bludgeoning"),
            DDBEnricherData.ChangeHelper.damageResistanceChange("piercing"),
            DDBEnricherData.ChangeHelper.damageResistanceChange("slashing"),
          );
        }
        const effect = {
          name: `Starry Form: ${formType} (Level ${data.min !== null ? data.min : "1"}-${data.max !== null ? data.max : "20"})`,
          options: {
            durationSeconds: 600,
            transfer: true,
          },
          activityMatch: this.formActivityName(formType),
          changes,
          data: {
            _id: utils.namedIDStub(formType, { prefix: "ef", postfix: `${data.min !== null ? data.min : "1"}` }),
            flags: {
              dae: {
                selfTarget: true,
                selfTargetAlways: true,
              },
              ddbimporter: {
                effectIdLevel: {
                  min: data.min,
                  max: data.max,
                },
              },
            },
          },
        };

        results.push(effect);
      });

    }

    return results;
  }


  override get effects(): IDDBEffectHint[] {
    const results = [
      ...this.enchantEffects,
      ...this.formEffects,
    ];


    return results;
  }

  override get override(): IDDBOverrideData {
    return {
      ignoredConsumptionActivities: ["Archer Attack", "Chalice Healing", "Dragon Constitution", "Twinkling Constellations (Change Form)"],
    };
  }
}
