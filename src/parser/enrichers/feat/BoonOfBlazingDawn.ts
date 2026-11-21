import DDBEnricherData from "../data/DDBEnricherData";
import Generic from "./Generic";

/**
 * Boon of Blazing Dawn: Burst of Sunlight (DDB's action) sheds Bright Light in a 30 foot radius and
 * Dim Light for 30 feet more until the start of your next turn, as the token light Boon of the
 * Bright Sun uses. Radiant immunity is DDB's modifier; Blazing Strike's damage type is a choice at
 * the roll. Extends Generic so DDB's action-matched activities still build on the feat.
 */
export default class BoonOfBlazingDawn extends Generic {

  override get effects(): IDDBEffectHint[] {
    if (this.isAction) return [];
    return [
      {
        name: "Burst of Sunlight",
        activityMatch: "Burst of Sunlight",
        options: {
          expiry: "sourceStart",
          // DDB's activity targets the creatures in the light, so the description says where it goes
          description: "Apply to yourself: you shed Bright Light in a 30 foot radius and Dim Light for an additional 30 feet. This light is sunlight.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.upgradeChange("30", 20, "token.light.bright"),
          DDBEnricherData.ChangeHelper.upgradeChange("60", 20, "token.light.dim"),
          DDBEnricherData.ChangeHelper.overrideChange("#fff4d6", 20, "token.light.color"),
          DDBEnricherData.ChangeHelper.overrideChange("0.25", 20, "token.light.alpha"),
        ],
      },
    ];
  }

}
