import DDBEnricherData from "../../data/DDBEnricherData";
import { durationPatch } from "../../data/ActivityShapes";

export default class FeyStep extends DDBEnricherData {

  /**
   * Summer's fire damage: the Mordenkainen's Tome of Foes eladrin deal their Charisma modifier
   * (minimum of 1), the Monsters of the Multiverse reprint deals the proficiency bonus instead.
   */
  get summerDamageFormula(): string {
    const description = this.ddbParser?.ddbDefinition?.description ?? this.ddbParser?.ddbDefinition?.snippet ?? "";
    return (/fire damage equal to your proficiency bonus/i).test(description)
      ? "@prof"
      : "max(1, @abilities.cha.mod)";
  }

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.TELEPORT;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Fey Step (Teleport)",
      targetType: "self",
      activationType: "bonus",
      overrideActivation: true,
      addItemConsume: true,
      data: {
        range: {
          override: true,
          value: "30",
          units: "ft",
          special: "",
        },
        target: {
          override: true,
          prompt: false,
          affects: {
            count: "1",
            type: "self",
          },
          template: {},
        },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Autumn (Save)",
          type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        },
        build: {
          generateSave: true,
          generateActivation: true,
          generateConsumption: false,
          generateDamage: false,
          generateTarget: true,
        },
        overrides: {
          noConsumeTargets: true,
          targetType: "creature",
          activationType: "special",
        },
      },
      {
        init: {
          name: "Winter (Save)",
          type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        },
        build: {
          generateSave: true,
          generateActivation: true,
          generateConsumption: false,
          generateDamage: false,
          generateTarget: true,
        },
        overrides: {
          noConsumeTargets: true,
          targetType: "creature",
          activationType: "special",
        },
      },
      {
        init: {
          name: "Spring (Teleport)",
          type: DDBEnricherData.ACTIVITY_TYPES.TELEPORT,
        },
        build: {
          generateActivation: true,
          generateConsumption: false,
          generateDamage: false,
          generateRange: true,
          generateTarget: true,
        },
        overrides: {
          noConsumeTargets: true,
          activationType: "special",
          data: {
            teleport: {
              override: true,
              value: "30",
            },
            range: {
              override: true,
              value: "5",
              units: "ft",
              special: "",
            },
            target: {
              override: true,
              prompt: false,
              affects: {
                count: "1",
                type: "creature",
                special: "One willing creature you touch within 5 feet.",
              },
              template: {},
            },
            duration: durationPatch({ units: "inst", override: true }),
          },
        },
      },
      {
        init: {
          name: "Summer (Damage)",
          type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        },
        build: {
          generateActivation: true,
          generateConsumption: false,
          generateDamage: true,
          generateTarget: true,
        },
        overrides: {
          noConsumeTargets: true,
          rangeSelf: true,
          activationType: "special",
          data: {
            target: {
              affects: {
                type: "enemy",
              },
              template: {
                contiguous: false,
                type: "radius",
                size: "5",
                units: "ft",
              },
            },
            damage: {
              parts: [
                DDBEnricherData.basicDamagePart({
                  customFormula: this.summerDamageFormula,
                  type: "fire",
                }),
              ],
            },
          },
        },
      },
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Charmed",
        statuses: ["charmed"],
        options: {
          durationSeconds: 60,
        },
        activityMatch: "Autumn (Save)",
      },
      {
        name: "Frightened",
        statuses: ["frightened"],
        options: {
          expiry: "sourceEnd",
        },
        activityMatch: "Winter (Save)",
      },
    ];
  }


  /**
   * The Dungeon Master's Guide variant eladrin casts misty step "once using this trait" and regains it
   * on a short or long rest, but DDB gives that trait no limited use, so the teleport has nothing to spend.
   */
  override get override(): IDDBOverrideData | null {
    const definition = this.ddbParser?.ddbDefinition;
    if (foundry.utils.getProperty(definition ?? {}, "limitedUse") || !(/once using this trait/i).test(definition?.description ?? "")) return null;
    return {
      uses: {
        spent: null,
        max: "1",
        recovery: [
          {
            period: "sr",
            type: "recoverAll",
          },
        ],
      },
    };
  }

}
