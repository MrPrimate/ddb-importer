import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Grim Hollow Expanded Grip, the "Zealous Grasp" DDB action. DDB builds a DC 15 Strength save for
 * a target, but the save is yours, made to keep hold of what an effect would make you drop.
 */
export default class ZealousGrasp extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      activationType: "special",
      activationCondition: "An effect forces you to drop what you are holding: a DC 15 Strength save, with Advantage, to keep your grip",
      targetType: "self",
      rangeSelf: true,
    };
  }

}
