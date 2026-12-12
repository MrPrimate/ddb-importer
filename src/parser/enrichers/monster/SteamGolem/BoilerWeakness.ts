import DDBEnricherData from "../../data/DDBEnricherData";

/**
 * Boiler Weakness: the steam golem itself makes the Constitution save, and only when it starts its
 * turn in water or after a soaking, so the save targets the golem with a special activation naming
 * that condition; the parser reads the 5 feet a relighting creature must be within as an area.
 * What the extinguished fire does is by hand.
 */
export default class BoilerWeakness extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      targetSelf: true,
      rangeSelf: true,
      noTemplate: true,
      activationType: "special",
      activationCondition: "At the start of its turn, if immersed in water or soaked with at least 20 gallons of water on its previous turn",
    };
  }

}
