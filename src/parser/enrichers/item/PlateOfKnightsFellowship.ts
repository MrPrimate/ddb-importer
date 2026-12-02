import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Plate of Knight's Fellowship (The Book of Many Things): a bonus action for the armor's use per dawn
 * summons a warrior spirit using the knight stat block within 30 feet for a minute (until it drops to
 * 0 hit points); it acts after you and obeys you. The summon is not built (a stat block by name only).
 */
export default class PlateOfKnightsFellowship extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Summon Spirit",
      activationCondition: "While wearing the armor: a knight in an unoccupied space within 30 feet, sharing your initiative and acting after you; with no command it Dodges",
      targetType: "space",
      noTemplate: true,
      data: {
        range: { value: "30", units: "ft", special: "", override: true },
        duration: { value: "1", units: "minute", special: "", override: true },
      },
    };
  }

}
