import DDBEnricherData from "../data/DDBEnricherData";

/**
 * A failed Wisdom save frightens each creature in the cone until the end of its next turn; DDB's
 * effect carries no expiry, so it is declared here.
 */
export default class ShadowHands extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
    };
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Shadow Hands: Frightened",
        activityMatch: "Cast",
        statuses: ["Frightened"],
        options: {
          expiry: "targetEnd",
          description: "Frightened until the end of your next turn.",
        },
      },
    ];
  }

}
