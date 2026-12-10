import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Locket of the Stolen Heart (The Griffon's Saddlebag: Book Two): immunity to being charmed while worn
 * (DDB's effect). Curse: if your love is dead while you're attuned, dying cursed means a DC 13 Wisdom
 * save whenever you're targeted by an effect that returns you to life, your soul lost forever on a
 * failure. DDB's save targets a creature, so it is made the wearer's own.
 */
export default class LocketOfTheStolenHeart extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Curse of the Stolen Heart",
      activationType: "special",
      activationCondition: "You died while cursed and are targeted by a spell or other effect that returns you to life: on a failed save your soul is lost forever, joining your lost love. The curse ends with greater restoration, remove curse, your love's return to life, or the dream spell dissolving the locket's illusions",
      overrideActivation: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: instantDuration(),
        // the curse outlasts the attunement
        visibility: { requireMagic: false },
      },
    };
  }

}
