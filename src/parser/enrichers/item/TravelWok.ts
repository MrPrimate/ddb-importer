import DDBEnricherData from "../data/DDBEnricherData";
import FryingPan from "./FryingPan";
import { itemActivity } from "./_ItemActivities";
import { activityDuration, activityRange } from "../data/ActivityShapes";

/**
 * Travel Wok (Obojima: Tales from the Tall Grass): a +1 Frying Pan dealing an extra 1d4 Fire damage
 * on a hit (DDB's), so it keeps the pan's Guard. Once per dawn, creatures that eat food cooked in it
 * within an hour of cooking gain 1d6 temporary hit points for 1 hour: Wok Food rolls them and spends
 * the dawn use. The hour they last is by hand.
 */
export default class TravelWok extends FryingPan {

  static FOOD = "Wok Food";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      ...super.additionalActivities,
      itemActivity(TravelWok.FOOD, DDBEnricherData.ACTIVITY_TYPES.HEAL, {
        noConsumeTargets: false,
        addItemConsume: true,
        itemConsumeValue: "1",
        targetType: "creature",
        data: {
          healing: DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, types: ["temphp"] }),
          range: activityRange({ units: "spec", value: "", special: "Creatures that eat the food" }),
          duration: activityDuration({ units: "hour", value: "1" }),
        } as Partial<I5eActivity>,
      }, {
        activationOverride: {
          type: "special",
          value: null,
          condition: "Each creature that eats food cooked in the wok within an hour of cooking; the temporary hit points last 1 hour",
        },
      }),
    ];
  }

}
