import DDBEnricherData from "../data/DDBEnricherData";
import { targetPatch } from "../data/ActivityShapes";

/**
 * Each target (one more per slot level above 3rd) has its Speed doubled. Its Advantage on Dexterity
 * (Acrobatics) checks only holds on a turn it moved, Opportunity Attacks against it have
 * Disadvantage, and it can end the spell on itself to succeed on a Dexterity save: all text.
 */
export default class SifsGrace extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        target: targetPatch({
          type: "creature",
          count: "@item.level - 2",
          choice: false,
          special: "A creature within reach",
          override: true,
        }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Sif's Grace",
        options: {
          description: "Your Speed is doubled and Opportunity Attacks against you have Disadvantage. If you moved on your turn you have Advantage on Dexterity (Acrobatics) checks. When an effect calls for a Dexterity save you can choose to succeed automatically, which ends the spell on you.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.movementMultiplierChange("2"),
        ],
      },
    ];
  }

}
