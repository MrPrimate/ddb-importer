import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { activityDuration, feetRange, instantDuration } from "../data/ActivityShapes";

/**
 * Eye of Starsight (Humblewood Tales): 3 charges, 1d3 at dusk (DDB's). Cosmic Insight is DDB's
 * Reaction, a charge to reroll a check, attack roll or save. Stellar Eye opens the amulet: a Bonus
 * Action floats the orb out or back, an action moves it 30 feet, and a charge shows you what it sees
 * for 10 minutes (Truesight 30 feet, blind beyond). Cosmic Insight is unavailable while the orb is out.
 */
export default class EyeOfStarsight extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cosmic Insight",
      activationType: "reaction",
      activationCondition: "After you roll a skill check, attack roll or saving throw but before the outcome is determined: reroll it and take the new result. Not while the orb is outside the amulet",
      overrideActivation: true,
      data: {
        duration: instantDuration(),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const open = "While the amulet is open (speak its command word)";
    return [
      itemFeature("Stellar Eye: Float the Orb", { activationType: "bonus", condition: `${open}: the orb floats out of its setting, or returns to rest` }),
      itemFeature("Stellar Eye: Move the Orb", { activationType: "action", condition: "While the orb is floating: it moves up to 30 feet in any direction, through openings as small as 1 inch", range: feetRange("30") }),
      itemFeature("Stellar Eye: Orb's Sight", {
        activationType: "special",
        condition: "While the orb is floating: you receive visual information from it. The orb has Truesight out to 30 feet, sees in all directions and is blind beyond 30 feet",
        charges: "1",
        duration: activityDuration({ units: "minute", value: "10" }),
      }),
    ];
  }

}
