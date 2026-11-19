import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Grim Hollow Boon of the Elder Horror. DDB carries the once per Long Rest use of Stabilizing Form
 * on the feat with no action, so the parser builds an unnamed activity for it. The Unstable Form
 * table belongs to the Aberrant Horror transformation, so the reroll stays with the player.
 */
export default class BoonOfTheElderHorror extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Stabilizing Form",
      activationType: "special",
      activationCondition: "You roll 25 or lower on the Unstable Form table: roll again and use the new result",
    };
  }

}
