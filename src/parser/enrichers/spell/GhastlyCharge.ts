import DDBEnricherData from "../data/DDBEnricherData";

/**
 * A failed Wisdom save frightens the creature until the start of the caster's next turn (DDB gave it
 * no duration), and it must use its Reaction to move away.
 */
export default class GhastlyCharge extends DDBEnricherData {

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Ghastly Charge: Frightened",
        statuses: ["Frightened"],
        options: {
          durationSeconds: null,
          expiry: "sourceStart",
          description: "Frightened until the start of the caster's next turn. You must immediately use your Reaction, if available, to move as far from the caster as you can by the safest route.",
        },
      },
    ];
  }

}
