import DDBEnricherData from "../data/DDBEnricherData";
import { limitedUses } from "../data/ActivityShapes";

/**
 * Mage Slayer. 2024 Guarded Mind turns a failed Intelligence, Wisdom or Charisma save into a
 * success once per Short or Long Rest. The 2014 feat has no Guarded Mind and no uses: its DDB
 * action is the reaction melee weapon attack against a creature within 5 feet casting a spell.
 */
export default class MageSlayer extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    if (this.is2014) {
      return {
        name: "Mage Slayer Attack",
        type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        activationType: "reaction",
        activationCondition: "A creature within 5 feet of you casts a spell; make a melee weapon attack against it",
      };
    }
    return {
      name: "Guarded Mind",
      type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
      activationType: "special",
      activationCondition: "You fail an Intelligence, Wisdom or Charisma saving throw; you succeed instead",
      targetType: "self",
      rangeSelf: true,
      // empty consume target spends this feat's own short rest use
      addItemConsume: true,
    };
  }

  override get override(): IDDBOverrideData {
    if (this.is2014) return { data: { name: "Mage Slayer" } };
    return {
      retainResourceConsumption: true,
      uses: limitedUses({
        max: "1",
        spent: null,
        period: "sr",
      }),
      data: {
        name: "Mage Slayer",
      },
    };
  }

}
