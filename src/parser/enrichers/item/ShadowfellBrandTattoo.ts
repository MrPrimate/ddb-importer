import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Shadowfell Brand Tattoo (Tasha's Cauldron of Everything): darkvision 60 feet and Advantage on
 * Stealth (DDB's modifiers), and Shadowy Defense: when you take damage, a reaction halves it, once
 * until the next sunset (dnd5e's dusk recovery; the official copy uses a long rest).
 */
export default class ShadowfellBrandTattoo extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Shadowy Defense",
      activationType: "reaction",
      activationCondition: "When you take damage: you become insubstantial for a moment, halving the damage",
      addItemConsume: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: instantDuration(),
      },
    };
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1", [{ period: "dusk", type: "recoverAll", formula: "" }]);
  }

}
