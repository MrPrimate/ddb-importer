import DDBEnricherData from "../../data/DDBEnricherData";
import type DDBClassFeatureEnricher from "../../DDBClassFeatureEnricher";
import { travelersTrickDie } from "./_TravelersTricks";
import { damagePatch, descriptionPatch, durationPatch } from "../../data/ActivityShapes";

export default class DarkBargain extends DDBEnricherData<DDBClassFeatureEnricher> {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.DAMAGE;
  }

  override get activity(): IDDBActivityData {
    return {
      targetType: "self",
      rangeSelf: true,
      activationType: "bonus",
      addItemConsume: true,
      itemConsumeTargetName: "Bardic Inspiration",
      data: {
        description: descriptionPatch({
          chatFlavor: "Gain the benefits of your chosen Eldritch Invocation for 10 minutes, taking Necrotic damage equal to the Bardic Inspiration die roll.",
        }),
        duration: durationPatch({ units: "minute", value: "10" }),
        damage: damagePatch({
          parts: [
            DDBEnricherData.basicDamagePart({
              customFormula: travelersTrickDie(this.ddbEnricher.isClass2014("Bard")),
              types: ["necrotic"],
            }),
          ],
        }),
      },
    };
  }

}
