import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Amulet of Retributive Healing (D&D Beyond Drops): 3 charges, 1d3 back at dawn (DDB's). When you
 * restore Hit Points to one other creature, a charge lets you regain the same amount: a heal of 0
 * with the amount entered as the roll's bonus, in place of the parsed utility.
 */
export default class AmuletOfRetributiveHealing extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Retributive Healing",
      activationType: "special",
      activationCondition: "When you restore Hit Points to one other creature: enter the amount restored as the roll's bonus",
      targetSelf: true,
      noTemplate: true,
      data: {
        // the amount restored is only known at the table, so it is entered as the roll's bonus
        healing: DDBEnricherData.basicDamagePart({ customFormula: "0", type: "healing" }),
        range: { value: null, units: "self", special: "", override: true },
        duration: { value: "", units: "inst", special: "", override: true },
      },
    };
  }

}
