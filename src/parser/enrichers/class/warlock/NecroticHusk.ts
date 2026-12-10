import DDBEnricherData from "../../data/DDBEnricherData";
import { rangePatch } from "../../data/ActivityShapes";

export default class NecroticHusk extends DDBEnricherData {
  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Heal 1 HP",
      activationType: "special",
      targetType: "self",
      addItemConsume: true,
      noTemplate: true,
      data: {
        healing: DDBEnricherData.basicDamagePart({
          customFormula: "1",
          types: ["healing"],
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Save vs Frightened",
          type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        },
        build: {
          generateSave: true,
          generateDamage: true,
          generateRange: true,
          noSpellslot: true,
        },
        overrides: {
          noConsumeTargets: true,
          activationType: "special",
          noTemplate: true,
          addActivityConsume: true,
          data: {
            damage: {
              parts: [
                DDBEnricherData.basicDamagePart({
                  number: 2,
                  denomination: 10,
                  bonus: `@classes.${this.classIdentifier("Warlock")}.levels`,
                  types: ["necrotic"],
                }),
              ],
            },
            save: {
              ability: ["con"],
              dc: {
                calculation: "spellcasting",
              },
            },
            range: rangePatch({ units: "spec", value: null }),
            target: {
              affects: {
                type: "enemy",
                choice: true,
              },
              template: {
                count: "",
                contiguous: false,
                type: "radius",
                size: "10",
                width: "",
                height: "",
                units: "ft",
              },
            },
          },
        },
      },
    ];
  }
}
