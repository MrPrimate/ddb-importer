import Generic from "./Generic";

/**
 * Heroes of Faerun Cult of the Dragon Initiate. Dragon's Terror (DDB's action) is a Wisdom save or
 * Frightened until the end of your next turn; the 24 hour immunity after a success or once the
 * effect ends is description only. The feat's and both actions' texts each build a Frightened
 * status effect, which the feat's linker attaches to every activity without a link, Inspired by
 * Fear included; all three are cleared (the actions by their own enrichers) and one Frightened is
 * built for the save only. Extends Generic so DDB's actions still build on the feat.
 */
export default class CultOfTheDragonInitiate extends Generic {

  override get clearAutoStatusEffect(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    if (this.isAction) return [];
    return [
      {
        name: "Dragon's Terror: Frightened",
        activityTypesMatch: ["save"],
        statuses: ["Frightened"],
        options: {
          expiry: "sourceEnd",
          description: "Frightened until the end of your next turn.",
        },
      },
    ];
  }

}
