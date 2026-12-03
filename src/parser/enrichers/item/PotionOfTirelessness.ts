import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Potion of Tirelessness (Arcana Unleashed, and the "(DMAU)" play-along reprint): for 24 hours you
 * don't need to sleep, magic can't put you to sleep, and a Long Rest can take 4 hours of quiet focus.
 * The official potion applies a Tireless effect (no changes: dnd5e has no sleep immunity); the parse
 * applied nothing.
 */
export default class PotionOfTirelessness extends DDBEnricherData {

  static TIRELESS = "Tireless";

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: PotionOfTirelessness.TIRELESS,
        options: {
          transfer: false,
          durationSeconds: 86400,
          description: "You don't need to sleep, and magic can't put you to sleep. You can finish a Long Rest in 4 hours spent in quiet focus, during which you retain consciousness.",
        },
      },
    ];
  }

}
