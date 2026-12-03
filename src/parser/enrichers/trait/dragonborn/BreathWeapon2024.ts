import DDBEnricherData from "../../data/DDBEnricherData";

export default class BreathWeapon2024 extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    if (this.is2014) return null;
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  /**
   * The official 2024 Dragonborn has one Breath Weapon its ancestor modifies (`feat:breath-weapon`),
   * so the option DDB merges into it keeps that identifier rather than its own.
   */
  override get identifier(): string | null {
    if (this.is2014) return null;
    return "breath-weapon";
  }

  get damageType(): string {
    return this.ddbParser.originalName.split(")")[0].split("(")[1].trim().toLowerCase();
  }

  override get activity(): IDDBActivityData {
    if (this.is2014) {
      return {
        rangeSelf: true,
      };
    }
    return {
      name: "Cone",
      rangeSelf: true,
      data: {
        damage: {
          onSave: "half",
          parts: [DDBEnricherData.basicDamagePart({
            customFormula: "@scale.dragonborn.breath-weapon",
            type: this.damageType,
          })],
        },
        target: {
          affects: {
            type: "creature",
          },
          template: {
            contiguous: false,
            type: "cone",
            size: "15",
            units: "ft",
          },
        },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.is2014) return [];
    return [
      {
        init: {
          name: "Line",
          type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        },
        build: {
          generateSave: true,
          generateDamage: true,
          damageParts: [DDBEnricherData.basicDamagePart({ customFormula: "@scale.dragonborn.breath-weapon", type: this.damageType })],
          targetOverride: {
            affects: {
              type: "creature",
            },
            template: {
              contiguous: false,
              type: "line",
              size: "30",
              units: "ft",
            },
          },
        },
        overrides: {
          rangeSelf: true,
        },
      },
    ];
  }

  // get override(): IDDBOverrideData {
  //   console.warn(this);
  //   const uses = this._getUsesWithSpent({
  //     type: "race",
  //     name: this.data.name,
  //   });
  //   return {
  //     data: {
  //       system: {
  //         uses,
  //       },
  //     },
  //   };
  // }

}
