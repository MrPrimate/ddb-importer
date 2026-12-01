import Generic from "../Generic";

/**
 * Chieftain's Presence level 15. Once per Short or Long Rest, a Warcry can force creatures of the
 * warlord's choice within its range to make a Wisdom save (DC 8 + Charisma modifier + proficiency
 * bonus) or be Frightened of the warlord until the end of their turn. DDB's save action is kept, as
 * are its copies of the Leadership Dice options with doubled range (shaped by their own enrichers).
 */
export default class BoomingShout extends Generic {

  override get activity(): IDDBActivityData | null {
    // DDB's save action is an Action; the shout comes with the Warcry that already took it
    if (!this.isAction) return null;
    return {
      activationType: "special",
      activationCondition: "You unleash your Warcry",
    };
  }

  override get effects(): IDDBEffectHint[] {
    // the feature and its same-named DDB action both resolve here; build the effect once
    if (this.isAction) return [];
    return [
      {
        name: "Booming Shout: Frightened",
        activityTypesMatch: ["save"],
        statuses: ["Frightened"],
        options: {
          transfer: false,
          expiry: "targetEnd",
        },
      },
    ];
  }

}
