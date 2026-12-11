import OngoingDamage from "../Generic/OngoingDamage";

/**
 * A failed save covers the creature in bile, which deals its Acid damage at the start of each of
 * the creature's turns until someone scrapes it off. The save itself deals nothing.
 */
export default class BileHex extends OngoingDamage {

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Bile Hex: Covered in Bile",
        activityTypesMatch: ["save"],
        options: {
          description: "Covered in bile, taking the Bile Hex's Acid damage at the start of each of its turns. A creature can use its action to scrape or wash off the bile, ending the effect.",
        },
      },
    ];
  }

}
