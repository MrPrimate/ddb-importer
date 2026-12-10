import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemUses } from "./_ItemActivities";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Shroud of Kairious (Tales from the Shadows): a censer. Its command word starts a 15-foot radius of
 * vapor around it for 2 hours, protecting creatures inside from time-altering magic (slow, haste,
 * time stop) and Oshragora's temporal distortions. While it emits, you can once jump back 1 hour in
 * time, which ends the vapor. Once used, it works again only from noon the next day: one daily use,
 * spent by the vapor. dnd5e has no noon recovery, so the use comes back at midnight (`day`, the
 * nearest calendar period) and the condition gives the noon rule.
 */
export default class ShroudOfKairious extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Vapor Shroud",
      activationType: "action",
      activationCondition: "Speak the command word; the vapor does not block sight, and creatures inside are immune to effects that alter time. Once used, the censer works again only from noon the next day",
      overrideActivation: true,
      addItemConsume: true,
      targetSelf: true,
      rangeSelf: true,
      data: {
        target: {
          override: true,
          affects: { type: "creature", count: "", choice: false, special: "" },
          template: { type: "radius", size: "15", units: "ft", count: "1", contiguous: false, width: "", height: "" },
        },
        duration: activityDuration({ units: "hour", value: "2" }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Jump Back in Time", {
        activationType: "action",
        condition: "Once, while the censer emits vapor, speak the command word: jump back 1 hour, losing progress and ill effects from that hour; the vapor then stops (remove its area)",
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    // DDB sends the item no limited use, so on a character import these are its only uses
    return itemUses(this, "1", [{ period: "day", type: "recoverAll", formula: "" }]);
  }

}
