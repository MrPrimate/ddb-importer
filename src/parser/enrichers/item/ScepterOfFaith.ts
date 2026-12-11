import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, setItemCastDetails } from "./_ItemActivities";
import { actionActivation, bonusActivation } from "../data/ActivityShapes";

/**
 * Scepter of Faith (The Griffon's Saddlebag: Book Two), a rod for a cleric: a bonus action casts
 * shield of faith on another creature at will. When an attacker within 60 feet damages a creature
 * under that spell, your reaction pushes the attacker 5 feet away from it (Spectral Shield). An
 * action casts guardian of faith or find the path (to a temple or holy site only), each once per
 * dawn (DDB's). DDB's utility, a 60-foot area, is replaced.
 */
export default class ScepterOfFaith extends DDBEnricherData {

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Spectral Shield", {
        activationType: "reaction",
        condition: "An attacker within 60 feet of you deals damage to a creature under the shield of faith cast from the rod: a spectral shield pushes the attacker 5 feet away from that creature",
        range: { value: "60", units: "ft" },
        targetCreature: true,
      }),
    ];
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, {
      "Shield of Faith": {
        activation: bonusActivation("A creature other than you"),
      },
      "Guardian of Faith": {
        activation: actionActivation(),
      },
      "Find the Path": {
        activation: actionActivation("Only to find the route to a temple or other holy site"),
      },
    });
  }

}
