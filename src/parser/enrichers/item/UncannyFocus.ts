import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Uncanny Focus (Obojima: Tales from the Tall Grass): for 1 minute you have Advantage on concentration
 * saves (DDB's effect), and becoming Incapacitated doesn't end your concentration (by hand). Drink
 * targets you, in place of the parse's touched creature.
 */
export default class UncannyFocus extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Drink",
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
    };
  }

}
