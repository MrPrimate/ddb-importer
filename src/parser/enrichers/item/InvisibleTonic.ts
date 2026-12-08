import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Invisible Tonic (Obojima: Tales from the Tall Grass): poured over an object that is Small or
 * smaller, it makes the object invisible until the effect is removed, as if it were a curse. The
 * pour targets one object; the invisibility is by hand.
 */
export default class InvisibleTonic extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Pour",
      targetType: "object",
      targetCount: "1",
      noTemplate: true,
      activationCondition: "An object that is Small or smaller",
      data: {
        duration: { value: "", units: "perm", special: "Until removed, as if it were a curse", override: true },
      },
    };
  }

}
