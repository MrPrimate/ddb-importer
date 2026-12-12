import DDBEnricherData from "../../data/DDBEnricherData";
import { selfRange, selfTarget, specialActivation } from "../../data/ActivityShapes";

/**
 * Coalesce: the change of form follows Gravedust's necrotic damage to a living creature and costs
 * no reaction, so it is a special activation on the ghoul itself. The form's length in minutes is
 * the necrotic damage dealt, tracked by hand.
 */
export default class Coalesce extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        activation: specialActivation("When the ghoul deals necrotic damage with Gravedust to a creature that isn't a Construct or Undead"),
        range: selfRange(),
        target: selfTarget(),
      },
    };
  }

}
