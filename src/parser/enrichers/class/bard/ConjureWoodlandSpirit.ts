import DDBEnricherData from "../../data/DDBEnricherData";
import type DDBClassFeatureEnricher from "../../DDBClassFeatureEnricher";
import { travelersTrickDie } from "./_TravelersTricks";
import { activitySave, damagePatch, descriptionPatch, durationPatch, rangePatch } from "../../data/ActivityShapes";

export default class ConjureWoodlandSpirit extends DDBEnricherData<DDBClassFeatureEnricher> {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      targetType: "enemy",
      activationType: "action",
      activationCondition: "An enemy moves into or leaves a space adjacent to the guardian spirit",
      addItemConsume: true,
      itemConsumeTargetName: "Bardic Inspiration",
      data: {
        description: descriptionPatch({
          chatFlavor: "Conjures a Large spectral guardian cat in an unoccupied space within 60 ft; lasts while you concentrate, up to 10 minutes.",
        }),
        range: rangePatch({ units: "ft", value: 60 }),
        duration: durationPatch({ units: "minute", value: "10" }),
        save: activitySave({
          ability: ["wis"],
          calculation: "wis",
        }),
        damage: damagePatch({
          onSave: "none",
          parts: [
            DDBEnricherData.basicDamagePart({
              customFormula: travelersTrickDie(this.ddbEnricher.isClass2014("Bard")),
              types: ["slashing"],
            }),
          ],
        }),
      },
    };
  }

}
