import DDBEnricherData from "../data/DDBEnricherData";
import { itemCheck } from "./_ItemActivities";
import { specialDuration } from "../data/ActivityShapes";

/**
 * Baton of Many Sizes (The Griffon's Saddlebag: Book One): a Magic action and command word extend the
 * rod up to 50 feet, or retract it (Extend). Longer than 10 feet it needs a Strength (Athletics) check
 * at the start of each of your turns to keep hold of, DC 8 plus 1 per 5 feet beyond 10 (Keep Hold,
 * with no DC set: the card would judge every length against one DC, so compare the result by hand).
 */
export default class BatonOfManySizes extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Extend",
      activationType: "action",
      activationCondition: "Use the command word: the rod extends in either direction up to 50 feet or as far as the space allows, stopping at a creature or surface and holding firm against a solid one. Repeat the command word as a Magic action to retract it. Dropping it, or attacking with it, while it's longer than 10 feet retracts it",
      overrideActivation: true,
      noConsumeTargets: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: specialDuration("Until it retracts"),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemCheck("Keep Hold", {
        ability: "str",
        skill: "ath",
        dc: "",
        activationType: "special",
        self: true,
        condition: "At the start of each of your turns while the rod is extended beyond 10 feet: the DC is 8 plus 1 for every 5 feet beyond 10 (9 at 15 feet, 16 at 50 feet)",
      }),
    ];
  }

}
