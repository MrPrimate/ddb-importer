import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Dr Dhrolin's Action Hero, the "Catch Jaws" DDB action: a Reaction to a bite or other mouth
 * attack hitting you that reduces the damage by 1d10 + your level. DDB builds a description
 * activity; the reduction rolls as healing, as Deflect Attack does.
 */
export default class CatchJaws extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      type: DDBEnricherData.ACTIVITY_TYPES.HEAL,
      activationType: "reaction",
      activationCondition: "A creature hits you with an attack that uses its mouth, such as a bite",
      targetType: "self",
      rangeSelf: true,
      noConsumeTargets: true,
      data: {
        healing: DDBEnricherData.basicDamagePart({
          number: 1,
          denomination: 10,
          bonus: "@details.level",
          types: ["healing"],
        }),
      },
    };
  }

}
