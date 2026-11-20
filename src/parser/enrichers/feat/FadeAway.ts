import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Xanathar's Guide Fade Away: once per Short or Long Rest, a reaction right after you take damage
 * makes you Invisible until the end of your next turn (targetEnd, which skips the turn it lands
 * on), or until you attack, deal damage or force a saving throw, which is left to the player.
 */
export default class FadeAway extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      // the id DDB's matching action gave the activity before this enricher, kept for re-imports
      id: "utilityFadAwfNe0",
      name: "Fade Away",
      activationType: "reaction",
      activationCondition: "Immediately after you take damage",
      targetType: "self",
      rangeSelf: true,
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Fade Away: Invisible",
        statuses: ["Invisible"],
        options: {
          durationSeconds: null,
          expiry: "targetEnd",
          description: "Invisible until the end of your next turn, or until you attack, deal damage or force someone to make a saving throw.",
        },
      },
    ];
  }

}
