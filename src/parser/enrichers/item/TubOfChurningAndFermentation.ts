import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Tub of Churning and Fermentation (The Griffon's Saddlebag: Book One): a lidded tub holding 2 gallons of
 * liquid or 1 cubic foot of material (the solid limit as its volume capacity, which DDB leaves unset; the
 * liquid limit stays in the description). It is a container, which has no uses or activities in dnd5e, so
 * its once-per-dawn ten-minute fermentation is tracked by hand.
 */
export default class TubOfChurningAndFermentation extends DDBEnricherData {

  override get override(): IDDBOverrideData {
    return {
      data: {
        system: {
          capacity: {
            volume: { value: 1, units: "cubicFoot" },
          },
        },
      } as IDDBOverrideData["data"],
    };
  }

}
