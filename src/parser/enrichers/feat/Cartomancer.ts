import Generic from "./Generic";
import { durationPatch } from "../data/ActivityShapes";

/**
 * The Book of Many Things Cartomancer. Prestidigitation is DDB's spell grant. Hidden Ace is DDB's two
 * actions, routed here by name, which both spent the feat's single use, so imbuing the card left
 * nothing to flourish it with. Imbuing happens when you finish a Long Rest, so it is a free
 * `longRest` activation (it shows on the rest card) applying an 8 hour tracking effect for the
 * imbued card; flourishing it keeps the once per Long Rest use. The card's spell is the player's
 * choice, cast from their own spells.
 * Extends Generic so DDB's action-matched activities still build on the feat.
 */
export default class Cartomancer extends Generic {

  static IMBUE = "Cartomancer: Hidden Ace - Imbue Card";

  get isImbue(): boolean {
    return this.name === Cartomancer.IMBUE;
  }

  override get activity(): IDDBActivityData | null {
    if (!this.isImbue) return null;
    return {
      name: Cartomancer.IMBUE,
      activationType: "longRest",
      activationCondition: "Imbue a card with a spell from your class's list that has a casting time of 1 action and a level you have spell slots for",
      targetType: "self",
      noConsumeTargets: true,
      data: {
        duration: durationPatch({ units: "hour", value: "8" }),
      },
    };
  }

  // built on DDB's action, which merges into the feat with its own activity's effect links
  override get effects(): IDDBEffectHint[] {
    if (!this.isImbue) return [];
    return [
      {
        name: "Hidden Ace: Imbued Card",
        activityMatch: Cartomancer.IMBUE,
        options: {
          durationSeconds: 28800,
          description: "A card is imbued with a spell for 8 hours. As a Bonus Action, flourish the card to cast the spell; the card then loses its magic.",
        },
      },
    ];
  }

}
