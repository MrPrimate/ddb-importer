import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Orcus Figurine (Candlekeep Mysteries): praying to Orcus for an hour while holding it has a 10
 * percent chance to summon his smoky avatar (a wraith that attacks every living creature and is the
 * DM's to run), once per 30 days. The parser joined the 30 foot aura (undead can't be turned, the
 * dead can't be raised) and the avatar's hour into one area; the aura stays in the description.
 */
export default class OrcusFigurine extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
      name: "Pray to Orcus",
      activationType: "hour",
      activationValue: 1,
      activationCondition: "Hold the figurine while praying; on 10 or lower the avatar appears for 1 hour, then not again for 30 days",
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: instantDuration(),
        roll: { prompt: false, visible: true, formula: "1d100", name: "Summon Avatar" },
      },
    };
  }

}
