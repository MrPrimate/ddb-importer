import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Grim Hollow Nimble Physique, the "Dodgy" DDB action: the Dodge action as a Bonus Action while
 * you wear no armor and wield no Shield.
 */
export default class Dodgy extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      activationCondition: "You aren't wearing armor or wielding a Shield",
      targetType: "self",
      rangeSelf: true,
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Dodgy: Dodging",
        activityMatch: "Dodgy",
        statuses: ["dodging"],
        options: {
          // the Dodge action lasts until the start of your next turn
          expiry: "sourceStart",
        },
      },
    ];
  }

}
