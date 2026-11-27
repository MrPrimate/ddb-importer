import DDBEnricherData from "../data/DDBEnricherData";

/**
 * The caster becomes an exact physical duplicate of a Humanoid of their size. The copied form has no
 * key, so the cast carries a self marker that lasts as long as the spell's concentration.
 */
export default class BodyWarpingOfGorgoroth extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      targetType: "self",
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Body Warping of Gorgoroth",
        activityMatch: "Cast",
        options: {
          description: "You are an exact physical duplicate of a Humanoid of your size that you could see when you cast the spell. Even a thorough physical examination finds no difference. Your voice and equipment don't change.",
        },
      },
    ];
  }

}
