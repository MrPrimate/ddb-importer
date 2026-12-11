import DDBEnricherData from "../../data/DDBEnricherData";
import { usesPatch } from "../../data/ActivityShapes";

export default class DrakesBreath extends DDBEnricherData {

  // get addAutoAdditionalActivities() {
  //   return true;
  // }

  damageTypes() {
    return [
      "acid",
      "cold",
      "fire",
      "lightning",
      "poison",
    ];
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.isAction) return [];
    return [
      {
        action: {
          name: "Drake's Breath",
          type: "class",
        },
        overrides: {
          id: "damagDrakeBreath",
          addItemConsume: true,
          data: {
            damage: {
              parts: [
                DDBEnricherData.basicDamagePart({
                  customFormula: `@scale.${this.subclassIdentifier("Drakewarden")}.drakes-breath`,
                  types: this.damageTypes(),
                }),
              ],
            },
          },
        },
      },
      {
        init: {
          name: "Use With Spell Slot",
          type: DDBEnricherData.ACTIVITY_TYPES.FORWARD,
        },
        build: {
        },
        overrides: {
          activationType: "special",
          data: {
            activity: {
              id: "damagDrakeBreath",
            },
            consumption: {
              targets: [
                {
                  type: "spellSlots",
                  value: "1",
                  target: "3",
                  scaling: { mode: "level", formula: "" },
                },
              ],
              scaling: {
                allowed: true,
                max: "",
              },
              spellSlot: true,
            },
            uses: usesPatch({ spent: null, max: "" }),
            midiProperties: {
              confirmTargets: "default",
            },
          },
        },
      },
    ];
  }

  // not yet implemented for features
  // get combineGrantedDamageModifiers() {
  //   return true;
  // }

  override get override(): IDDBOverrideData {
    return {
      uses: this._getUsesWithSpent({
        type: "class",
        name: "Drake's Breath",
        max: "1",
        period: "lr",
      }),
    };
  }

}
