import { DICTIONARY } from "../../../../config/_module";
import DDBEnricherData from "../../data/DDBEnricherData";
import { damagePatch, rangePatch } from "../../data/ActivityShapes";

// 2024 version
export default class PathToTheGrave extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Activate Path to the Grave",
      addItemConsume: true,
      itemConsumeTargetName: "Channel Divinity",
      activationType: "bonus",
      data: {
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        activityMatch: "Activate Path to the Grave",
        name: "Cursed",
        statuses: ["Cursed"],
        options: {
          expiry: "sourceStart",
        },
        changes: DICTIONARY.actor.abilities.map((ability) => DDBEnricherData.ChangeHelper.disadvantageAbilitySaveChange(ability.value)),
      },
    ];
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "End Curse",
          type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        },
        overrides: {
          activationType: "special",
          data: {
            range: rangePatch({ units: "ft", value: 30 }),
            damage: damagePatch({
              parts: [
                DDBEnricherData.basicDamagePart({
                  customFormula: `@classes.${this.classIdentifier("Cleric")}.levels`,
                  types: ["necrotic", "radiant"],
                }),
              ],
            }),
          },
        },
      },
    ];
  }

}
