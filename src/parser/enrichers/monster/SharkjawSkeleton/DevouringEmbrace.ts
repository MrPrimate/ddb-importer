import DDBEnricherData from "../../data/DDBEnricherData";
import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { actionActivation, feetRange, specialActivation } from "../../data/ActivityShapes";

/**
 * Devouring Embrace: the action devours a grappled creature, which is restrained in the jaws; the
 * 2d6 piercing comes at the start of each of the skeleton's turns while it holds a devoured target,
 * so that roll is a special activation and the devouring is a utility of its own carrying the
 * Restrained effect. The parser's Strength check stays an action, as prying the target free is
 * another creature's action. Moving the devoured target along is by hand.
 */
export default class DevouringEmbrace extends _MonsterFeatureSupport {

  override get activity(): IDDBActivityData {
    return {
      name: "Jaws Damage",
      primaryOnly: true,
      data: {
        activation: specialActivation("The start of each of the skeleton's turns, to the devoured creature"),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const devour = this.extra("Devour", "ddbDevourEmbrace", DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
      activationOverride: actionActivation("A Medium or smaller creature grappled by the skeleton"),
      rangeOverride: feetRange(5),
    });
    // the devouring applies the Devoured effect
    return [{ ...devour, overrides: { ...devour.overrides, noeffect: false } }];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Devoured",
        statuses: ["Restrained"],
        activityMatch: "Devour",
        options: { description: "The grapple ends (remove Grappled). Restrained in the skeleton's jaws, taking 2d6 piercing damage at the start of each of the skeleton's turns. A creature can use its action to pry the target out with a DC 13 Strength check." },
      },
    ];
  }

}
