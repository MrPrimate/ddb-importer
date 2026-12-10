import DDBEnricherData from "../data/DDBEnricherData";
import { rangePatch } from "../data/ActivityShapes";

/**
 * Northlands Boisterous Roar, the "Mighty Yell" DDB action: scoring a Critical Hit, you and allies
 * within 5 feet resist all damage and enemies within 5 feet are vulnerable to it, until the end of
 * your next turn. Apply the matching effect to each creature from the card.
 */
export default class MightyYell extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      activationType: "special",
      activationCondition: "You score a Critical Hit",
      targetType: "creature",
      data: {
        range: rangePatch({ units: "ft", value: "5", override: true }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Mighty Yell: Resistance",
        activityMatch: "Mighty Yell",
        changes: [DDBEnricherData.ChangeHelper.damageResistanceChange("ALL")],
        options: { expiry: "sourceEnd", description: "You and allies within 5 feet: Resistance to all damage." },
      },
      {
        name: "Mighty Yell: Vulnerability",
        activityMatch: "Mighty Yell",
        changes: [DDBEnricherData.ChangeHelper.damageVulnerabilityChange("ALL")],
        options: { expiry: "sourceEnd", description: "Enemies within 5 feet: Vulnerability to all damage." },
      },
    ];
  }

}
