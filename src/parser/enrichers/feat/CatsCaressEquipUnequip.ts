import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Heliana's Cat's Caress, the "Cat's Caress: Equip/Unequip" DDB action: equipping or unequipping
 * one or a pair of claws takes a bonus action or an action; DDB sends an action.
 */
export default class CatsCaressEquipUnequip extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      activationType: "bonus",
      activationCondition: "Or an action",
    };
  }

}
