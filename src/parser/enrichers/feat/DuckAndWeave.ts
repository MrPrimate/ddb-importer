import DDBEnricherData from "../data/DDBEnricherData";

/** Northlands Giant Slayer, the "Duck and Weave" DDB action: the Dodge action as a Bonus Action within 5 feet of a Large or larger creature. */
export default class DuckAndWeave extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      activationType: "bonus",
      activationCondition: "You are within 5 feet of a Large or larger creature: take the Dodge action",
      targetType: "self",
      rangeSelf: true,
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Dodging",
        activityMatch: "Duck and Weave",
        statuses: ["Dodging"],
        options: { expiry: "sourceStart" },
      },
    ];
  }

}
