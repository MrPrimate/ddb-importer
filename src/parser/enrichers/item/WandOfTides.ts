import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemUses } from "./_ItemActivities";
import { lastChargeCheck } from "./_LastChargeCheck";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Wand of Tides (Book of Ebon Tides): you can't be paralyzed while holding it (DDB's modifier). A
 * charge warps the space around you with tangible shadows for 3 rounds: creatures moving toward you
 * treat it as difficult terrain, and attacks against you have Disadvantage (AC5e). It regains 1d4 + 1
 * at midnight (a daily recovery); spending the last charge risks the wand on a d20.
 */
export default class WandOfTides extends DDBEnricherData {

  static SHADOWS = "Tangible Shadows";

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature(WandOfTides.SHADOWS, {
        activationType: "action",
        condition: "Creatures moving toward you move as if in difficult terrain, and attack rolls against you have Disadvantage; you can end it early",
        charges: "1",
        duration: activityDuration({ units: "round", value: "3" }),
        effects: true,
      }),
      lastChargeCheck(),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Wand of Tides: Tangible Shadows",
        activityMatch: WandOfTides.SHADOWS,
        options: {
          transfer: false,
          durationSeconds: 18,
          description: "Creatures moving toward you move as if in difficult terrain, and attack rolls against you have Disadvantage.",
        },
        ac5eChanges: [DDBEnricherData.ChangeHelper.ac5eChange("1", 20, "flags.automated-conditions-5e.grants.attack.disadvantage")],
      },
    ];
  }

  override get override(): IDDBOverrideData {
    // DDB sends the item no limited use, so on a character import these are its only uses
    return itemUses(this, "5", [{ period: "day", type: "formula", formula: "1d4 + 1" }]);
  }

}
