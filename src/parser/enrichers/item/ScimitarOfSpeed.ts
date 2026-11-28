import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Scimitar of Speed: one attack with it as a Bonus Action on each of your turns. The official
 * 2024 item makes its one attack activity a special activation for an Action or a Bonus Action;
 * the 2014 printing has the same rule, so it takes the same shape.
 */
export default class ScimitarOfSpeed extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      primaryOnly: true,
      activationType: "special",
      activationCondition: "Action or Bonus Action (one Bonus Action attack on each of your turns)",
    };
  }

}
