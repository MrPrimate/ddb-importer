import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemProperty, setItemCastDetails } from "./_ItemActivities";
import { actionActivation, activityDuration, activityRange, activityTemplate, instantDuration } from "../data/ActivityShapes";

/**
 * Rod of Water Absorption (The Griffon's Saddlebag: Book Two): holds up to 40 gallons, absorbing up to
 * 10 a minute and 100 a day (Absorb Water; the water is tracked by hand). An action casts create or
 * destroy water (Create Water only, up to 4th level) with water from the rod (DDB's cast). An action
 * fires 10 or more gallons in a 30-foot by 1-foot line: a DC 15 Dexterity save, 2d6 bludgeoning per 10
 * gallons and pushed 10 feet away on a failure, half and not pushed on a success (Torrent, scaled per
 * 10 gallons; DDB's save, without its duration, and with its half damage).
 */
export default class RodOfWaterAbsorption extends DDBEnricherData {

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Absorb Water", {
        activationType: "action",
        condition: "Hold the open end of the rod underwater and speak its first command word: submerged for the full minute, it absorbs 10 gallons of water (it holds up to 40 gallons and absorbs up to 100 each day)",
        duration: activityDuration({ units: "minute", value: "1" }),
      }),
      itemProperty("Torrent", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["dex"], dc: "15" },
        damageParts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 6, types: ["bludgeoning"], scalingMode: "whole", scalingNumber: 2 })],
        onSave: "half",
        activationType: "action",
        condition: "Speak the third command word: 10 or more gallons erupt from the rod, up to the water it holds. Scale it to the tens of gallons used (remove them by hand). A creature that fails is pushed 10 feet away from you",
        selfTarget: false,
        template: activityTemplate({ type: "line", size: "30", width: "1" }),
        range: activityRange({ units: "self", value: "" }),
        scalingMax: "4",
        data: { duration: instantDuration() },
      }),
    ];
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, {
      "Create or Destroy Water": {
        activation: actionActivation("Speak the second command word: Create Water only (not the spell's destroy options), at up to 4th level. Each gallon created comes from the rod's water, and rain uses 10 gallons per slot level (by hand)"),
      },
    });
    // cast at 1st to 4th level: the scaling picks the level
    for (const activity of Object.values((this.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {})) {
      if (activity.type === "cast") foundry.utils.setProperty(activity, "consumption.scaling", { allowed: true, max: "4" });
    }
  }

}
