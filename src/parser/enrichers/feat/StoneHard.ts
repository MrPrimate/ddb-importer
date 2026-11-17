import DDBEnricherData from "../data/DDBEnricherData";

/**
 * LotR Stone-Hard: dropping to 1 hit point instead of 0 is a 1 hit point heal on the
 * reduced-to-zero trigger, as for Relentless Endurance. Once per short or long rest.
 */
export default class StoneHard extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      // the id DDB's matching action gave the activity before this enricher, kept for re-imports
      id: "utilityStonefNe0",
      name: "Stone-Hard",
      activationType: "special",
      activationCondition: "When you are reduced to 0 hit points but not killed outright",
      targetType: "self",
      rangeSelf: true,
      addItemConsume: true,
      data: {
        healing: DDBEnricherData.basicDamagePart({
          customFormula: "1",
          types: ["healing"],
        }),
      },
    };
  }

}
