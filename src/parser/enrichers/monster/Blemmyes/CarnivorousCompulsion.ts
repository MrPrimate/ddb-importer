import DDBEnricherData from "../../data/DDBEnricherData";
import { selfRange, selfTarget, specialActivation } from "../../data/ActivityShapes";

/**
 * Carnivorous Compulsion: the blemmyes makes the start-of-turn Wisdom save itself, and only while it
 * can see an incapacitated creature, so it is a special activation with that condition rather than
 * turn start.
 */
export default class CarnivorousCompulsion extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        activation: specialActivation("At the start of each of its turns, if the blemmyes can see an incapacitated creature"),
        range: selfRange(),
        target: selfTarget(),
      },
    };
  }

}
