import DDBEnricherData from "../../data/DDBEnricherData";
import { activitySave, rangePatch, targetPatch, templatePatch } from "../../data/ActivityShapes";

export default class MoteOfPotential extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return this.isAction ? DDBEnricherData.ACTIVITY_TYPES.NONE : DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Attack Save vs Mote of Potential",
      noConsumeTargets: true,
      data: {
        save: activitySave({
          ability: ["con"],
          calculation: "spellcasting",
        }),
        damage: {
          parts: [
            DDBEnricherData.basicDamagePart({
              customFormula: "@scaling",
              types: ["thunder"],
            }),
          ],
        },
        range: rangePatch({ units: "spec" }),
        consumption: {
          scaling: {
            allowed: true,
            max: `@scale.${this.classIdentifier("Bard")}.inspiration.faces`,
          },
        },
        target: targetPatch({
          type: "creature",
          count: "",
          template: templatePatch({ contiguous: false, type: "radius", size: "10", units: "ft" }),
          prompt: false,
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Temp HP from Mote of Potential Save",
          type: DDBEnricherData.ACTIVITY_TYPES.HEAL,
        },
        build: {
          generateConsumption: true,
          generateTarget: true,
          generateActivation: false,
          generateHealing: true,
          consumptionOverride: {
            scaling: {
              allowed: true,
              max: `@scale.${this.classIdentifier("Bard")}.inspiration.faces`,
            },
          },
        },
        overrides: {
          noTemplate: true,
          activationType: "special",
          noConsumeTargets: true,
          data: {
            healing: DDBEnricherData.basicDamagePart({
              customFormula: "@scaling + max(1, @abilities.cha.mod)",
              types: ["temphp"],
            }),
          },
        },
      },
    ];
  }

}
