import Generic from "./Generic";

/**
 * Boon of Looming Shadows: Dancing Silhouette (DDB's Bonus Action) takes the Dodge action, so it
 * applies Dodging until the start of your next turn. The longer reach on the Attack action is
 * description only. Extends Generic so DDB's action-matched activities still build on the feat.
 */
export default class BoonOfLoomingShadows extends Generic {

  override get effects(): IDDBEffectHint[] {
    if (this.isAction) return [];
    return [
      {
        name: "Dancing Silhouette: Dodging",
        activityMatch: "Dancing Silhouette: Dodge",
        statuses: ["dodging"],
        options: { expiry: "sourceStart" },
      },
    ];
  }

}
