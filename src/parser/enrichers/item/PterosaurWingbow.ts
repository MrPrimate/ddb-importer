import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemFeature } from "./_ItemActivities";
import { specialDuration } from "../data/ActivityShapes";

/**
 * Pterosaur Wingbow (Dr Dhrolin's Dictionary of Dinosaurs), every bow record and DDB's root: DDB's
 * +2 stands. As a Bonus Action it unfurls into a gliding wing: while not Incapacitated you descend
 * safely, gliding 2 feet horizontally per foot of descent without using movement, and take no
 * falling damage (a dnd5e 6.1 falling damage rule).
 */
export default class PterosaurWingbow extends WeaponProperties {

  static UNFURL = "Unfurl the Wing";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature(PterosaurWingbow.UNFURL, {
        activationType: "bonus",
        condition: "While you are not Incapacitated",
        duration: specialDuration("Until you furl the wing"),
        effects: true,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Gliding Wing",
      activityMatch: PterosaurWingbow.UNFURL,
      options: {
        transfer: false,
        durationSeconds: null,
        expiry: null,
        description: "While not Incapacitated, you descend safely from any height, gliding 2 feet in any horizontal direction for every 1 foot you descend without using any movement. You take no falling damage while descending this way.",
      },
      changes: DDBEnricherData.ChangeHelper.fallingDamageChanges("While not Incapacitated, you have Immunity to falling damage."),
    }];
  }

}
