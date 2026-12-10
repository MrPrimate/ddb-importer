import DDBEnricherData from "../../data/DDBEnricherData";
import { durationPatch } from "../../data/ActivityShapes";

export default class SymbioticEntity extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Create Symbiotic Entity",
      targetType: "self",
      addItemConsume: true,
      data: {
        healing: DDBEnricherData.basicDamagePart({
          customFormula: `@classes.${this.classIdentifier("Druid")}.levels * 4`,
          types: ["temphp"],
        }),
        duration: durationPatch({ units: "minute", value: "10" }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Symbiotic Entity",
        activityMatch: "Create Symbiotic Entity",
        options: {
          description: "Ends when temporary hit points are lost.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.unsignedAddChange("1d6[necrotic]", 20, "system.rolls.damage.mwak.bonus"),
          DDBEnricherData.ChangeHelper.addChange("1", 20, `system.scale.${this.subclassIdentifier("Circle of Spores")}.halo-of-spores.number`),
        ],
      },

    ];
  }

}
