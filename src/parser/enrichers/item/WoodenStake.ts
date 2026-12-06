import DDBEnricherData from "../data/DDBEnricherData";
import { itemCheck } from "./_ItemActivities";

/**
 * Wooden Stake (Vampire: The Masquerade: Bound by Blood): beside DDB's weapon attack, Driving the Stake,
 * an action and your own DC 15 Intelligence (Medicine) check against a Restrained or Unconscious Kindred
 * within 5 feet.
 */
export default class WoodenStake extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemCheck("Drive the Stake", {
        ability: "int",
        skill: "med",
        dc: "15",
        self: true,
        condition: "A Kindred with the Restrained or Unconscious condition within 5 feet of you: on a success the stake is driven into its heart",
      }),
    ];
  }

}
