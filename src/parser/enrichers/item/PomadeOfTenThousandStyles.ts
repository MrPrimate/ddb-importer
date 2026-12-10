import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";
import { specialDuration } from "../data/ActivityShapes";

/**
 * Pomade of Ten Thousand Styles (The Griffon's Saddlebag: Book One): holds 4 uses and regains 1d4 at
 * dawn (text; DDB has no uses). Applying one takes 1 minute and restyles your hair until your next
 * Long Rest (Restyle). Seven days of the same change make it permanent (text).
 */
export default class PomadeOfTenThousandStyles extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Restyle",
      activationType: "minute",
      activationValue: 1,
      activationCondition: "Change your hair's color, style, thickness and length (up to 1 foot longer or shorter)",
      overrideActivation: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      targetSelf: true,
      rangeSelf: true,
      data: {
        duration: specialDuration("Until you finish a Long Rest"),
      } as Partial<I5eActivity>,
    };
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "4", [{ period: "dawn", type: "formula", formula: "1d4" }]);
  }

}
