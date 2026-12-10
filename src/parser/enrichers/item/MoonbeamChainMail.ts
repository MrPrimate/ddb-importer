import DDBEnricherData from "../data/DDBEnricherData";
import { specialDuration } from "../data/ActivityShapes";

/**
 * Moonbeam Chain Mail (Book of Ebon Tides): +1 chain mail (DDB's bonus) weighing 5 pounds that always
 * glows, which you are proficient with even without heavy armor proficiency. Under moonlight the bonus
 * rises to +2 (a self-applied +1 AC). It also grants an additional use of Wild Shape, which an item
 * effect cannot reach on the Wild Shape feature itself, so it stays in the description.
 */
export default class MoonbeamChainMail extends DDBEnricherData {

  static MOONLIGHT = "Under Moonlight";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: MoonbeamChainMail.MOONLIGHT,
      activationType: "special",
      activationCondition: "While you stand under moonlight, the armor's bonus to AC is +2",
      targetSelf: true,
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: specialDuration("While under moonlight"),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Moonbeam Chain Mail: Moonlight",
        activityMatch: MoonbeamChainMail.MOONLIGHT,
        options: { transfer: false, description: "The armor's bonus to AC rises to +2 under moonlight." },
        changes: [DDBEnricherData.ChangeHelper.addChange("1", 20, "system.attributes.ac.bonus")],
      },
    ];
  }

  // proficient regardless of heavy armor proficiency
  override get override(): IDDBOverrideData {
    return { data: { system: { proficient: 1 } } };
  }

}
