import DDBEnricherData from "../../data/DDBEnricherData";
import { durationPatch } from "../../data/ActivityShapes";

export default class PetalDance extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return this.isAction ? null : DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    if (this.isAction) return {};
    return {
      name: "Conjure Petals",
      useActivitySnippet: true,
      activationType: "bonus",
      addItemConsume: true,
      itemConsumeTargetName: "Wild Shape",
      data: {
        range: { value: "30", units: "ft", special: "" },
        duration: durationPatch({ units: "hour", value: "1", special: "" }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.isAction) return [];
    return [
      {
        init: {
          name: "Petal Dance: Lunge",
          type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        },
        build: {
          noeffect: true,
          generateActivation: true,
          generateRange: true,
          generateTarget: true,
          generateDamage: true,
          generateConsumption: false,
          activationOverride: {
            type: "bonus",
            value: 1,
            condition: "",
          },
          rangeOverride: {
            value: "30",
            units: "ft",
            special: "",
          },
          damageParts: [
            DDBEnricherData.basicDamagePart({
              customFormula: `@scale.${this.subclassIdentifier("Circle of the Petal")}.petal-dance + @mod`,
              types: ["slashing"],
            }),
          ],
        },
        overrides: {
          useActivitySnippet: true,
        },
      },
      {
        init: {
          name: "Petal Dance: Protection",
          type: DDBEnricherData.ACTIVITY_TYPES.HEAL,
        },
        build: {
          noeffect: true,
          generateActivation: true,
          generateRange: true,
          generateTarget: true,
          generateHealing: true,
          generateConsumption: false,
          chatFlavor: "The cloud dissipates once it has protected in this way.",
          activationOverride: {
            type: "reaction",
            value: 1,
            condition: "When you or a creature you can see takes damage",
          },
          rangeOverride: {
            value: "30",
            units: "ft",
            special: "",
          },
          healingPart: DDBEnricherData.basicDamagePart({
            customFormula: `@classes.${this.classIdentifier("Druid")}.levels + @abilities.wis.mod`,
            type: "healing",
          }),
        },
        overrides: {
          useActivitySnippet: true,
        },
      },
    ];
  }

}
