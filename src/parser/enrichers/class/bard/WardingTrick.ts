import DDBEnricherData from "../../data/DDBEnricherData";
import type DDBClassFeatureEnricher from "../../DDBClassFeatureEnricher";
import { travelersTrickDie } from "./_TravelersTricks";
import { activityActivation, activitySave, classLevelVisibility, damagePatch, descriptionPatch, durationPatch, rangePatch } from "../../data/ActivityShapes";

export default class WardingTrick extends DDBEnricherData<DDBClassFeatureEnricher> {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      targetType: "ally",
      activationType: "action",
      addItemConsume: true,
      itemConsumeTargetName: "Bardic Inspiration",
      data: {
        description: descriptionPatch({
          chatFlavor: "The ward lasts for as long as you maintain Concentration, up to 10 minutes.",
        }),
        range: rangePatch({ units: "ft", value: 60 }),
        duration: durationPatch({ units: "minute", value: "10" }),
        healing: DDBEnricherData.basicDamagePart({
          customFormula: `${travelersTrickDie(this.ddbEnricher.isClass2014("Bard"))} + max(1, @abilities.wis.mod)`,
          types: ["temphp"],
        }),
      },
    };
  }

  // 6th level: a creature that damages the warded ally saves (Wisdom, the bard's save DC) or takes Radiant damage
  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Ward Retaliation",
          type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        },
        build: {
          generateConsumption: false,
          generateTarget: true,
          generateActivation: true,
          generateSave: true,
          generateDamage: true,
          saveOverride: activitySave({ ability: ["wis"], calculation: "wis" }),
          damageParts: [DDBEnricherData.basicDamagePart({
            customFormula: travelersTrickDie(this.ddbEnricher.isClass2014("Bard")),
            types: ["radiant"],
          })],
          activationOverride: activityActivation({
            type: "special",
            value: 1,
            condition: "A creature damages the ally while the ward's Temporary Hit Points remain",
          }),
        },
        overrides: {
          targetType: "creature",
          targetCount: 1,
          noTemplate: true,
          data: { damage: damagePatch({ onSave: "none" }), visibility: classLevelVisibility(this.classIdentifier("Bard"), 6) },
        },
      },
    ];
  }

}
