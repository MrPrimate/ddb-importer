import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Chi-Balancing Tea (The Griffon's Saddlebag: Book Two), a potion: drinking it cures short-term
 * madness and ends being Charmed or Frightened (by hand), and a monk of level 2 or higher regains
 * 1d4 + 1 expended focus (ki) points. The monk's own Drink also refunds them from
 * `feat:monks-focus`, shown only to a monk of that level.
 */
export default class ChiBalancingTea extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Drink",
      activationCondition: "Cures any short-term madness and ends the Charmed and Frightened conditions on you",
      overrideActivation: true,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity("Drink (Monk)", DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        addItemConsume: true,
        itemConsumeValue: "1",
        noConsumeTargets: false,
        additionalConsumptionTargets: [{ type: "itemUses", target: "feat:monks-focus", value: "-(1d4 + 1)", scaling: { mode: "", formula: "" } }],
        data: {
          duration: instantDuration(),
          // a visibility identifier alone hides nothing without a minimum level
          visibility: { identifier: DDBEnricherData.classIdentifier("Monk"), level: { min: 2, max: null } },
        },
      }, {
        activationOverride: { type: "action", value: 1, condition: "Drink the tea: cures short-term madness, ends Charmed and Frightened, and you regain 1d4 + 1 expended focus (ki) points" },
      }),
    ];
  }

}
