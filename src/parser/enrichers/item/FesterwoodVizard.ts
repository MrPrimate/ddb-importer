import SRDSummonItem from "./SRDSummonItem";
import { itemFeature } from "./_ItemActivities";

/**
 * Festerwood Vizard (The Griffon's Saddlebag: Book One): Blindsight 10 feet (DDB's). Once per dusk a
 * Magic action releases a swarm of beetles (the SRD summon table's swarm of insects, on DDB's dusk
 * use), which moves and makes one attack as part of that action. It takes no turns of its own: a Bonus
 * Action on each later turn commands it again (Command the Swarm).
 */
export default class FesterwoodVizard extends SRDSummonItem {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      ...(super.additionalActivities ?? []),
      itemFeature("Command the Swarm", {
        activationType: "bonus",
        condition: "The swarm moves and makes one attack. While you are Incapacitated it takes the Dodge action and avoids danger",
      }),
    ];
  }

}
