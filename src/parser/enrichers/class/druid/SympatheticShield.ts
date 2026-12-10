import DDBEnricherData from "../../data/DDBEnricherData";
import { rangePatch } from "../../data/ActivityShapes";

export default class SympatheticShield extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Create Shield",
      targetType: "creature",
      activationType: "action",
      addItemConsume: true,
      itemConsumeTargetName: "Wild Shape",
      data: {
        range: rangePatch({ units: "ft", value: "30" }),
        healing: DDBEnricherData.basicDamagePart({
          customFormula: `(floor(@classes.${this.classIdentifier("Druid")}.levels / 3))d10`,
          types: ["temphp"],
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.isAction) return [];
    return [
      { action: { name: "Sympathetic Shield: Retaliation", type: "class" } },
    ];
  }

  override get effects(): IDDBEffectHint[] {
    if (this.isAction) return [];
    return [
      {
        name: "Sympathetic Shield",
        activityMatch: "Create Shield",
        options: {
          description: "The shielded creature has a +1 bonus to AC until the temporary hit points are expended or replaced.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.unsignedAddChange("1", 20, "system.attributes.ac.bonus"),
        ],
      },
    ];
  }

}
