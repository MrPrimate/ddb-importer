import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Pendant of Grave Regeneration (Flee, Mortals!): 5 hit points at the start of your turn while you
 * have at least 1 (the parse read the formula as "+ 5", at touch range), and, while the curse holds,
 * you can't remove it and your creature type is Undead.
 */
export default class PendantOfGraveRegeneration extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Grave Regeneration",
      activationType: "special",
      activationCondition: "At the start of your turn, if you have at least 1 hit point",
      overrideActivation: true,
      targetSelf: true,
      rangeSelf: true,
      noTemplate: true,
      data: {
        healing: DDBEnricherData.basicDamagePart({ bonus: "5", types: ["healing"] }),
        duration: instantDuration(),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Pendant of Grave Regeneration: Undead",
        options: {
          transfer: true,
          description: "Until the curse is broken with remove curse or similar magic, you can't take the pendant off and your creature type is Undead.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.overrideChange("undead", 30, "system.details.type.value"),
        ],
      },
    ];
  }

}
