import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Bloodwell Vial (Tasha's Cauldron of Everything), the root and the +1 to +3 records: a spellcasting
 * focus with the spell attack and save DC bonus (DDB's modifiers), and once per dawn, when you roll
 * Hit Dice to recover hit points, you regain 5 sorcery points (as the official copy, a negative
 * spend of the sorcery points feature, which a character import links to the actor's item).
 */
export default class BloodwellVial extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Regain Sorcery Points",
      activationType: "special",
      activationCondition: "When you roll any Hit Dice to recover hit points while carrying the vial",
      addItemConsume: true,
      additionalConsumptionTargets: [{ type: "itemUses", target: "feat:sorcery-points", value: "-5" }],
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: instantDuration(),
      },
    };
  }

  override get override(): IDDBOverrideData {
    return {
      replaceActivityUses: true,
      descriptionSuffix:
        "<p>Recovery needs a Sorcery Points feature on your sheet. A character import links it; otherwise " +
        "select that feature in the activity’s second Item Uses consumption target.</p>",
    };
  }

}
