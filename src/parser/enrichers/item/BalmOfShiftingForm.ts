import DDBEnricherData from "../data/DDBEnricherData";
import { specialDuration } from "../data/ActivityShapes";

/**
 * Balm of Shifting Form (Where Evil Lives): a dose rubbed on as an action alters the user's
 * superficial features until they finish a long rest; the dose is used up (a spent trinket, so the
 * stack drops by one). The parse took the 8 hours of brewing as the duration. The doubled proficiency
 * and Advantage on checks to create a visual disguise are in the effect's description.
 */
export default class BalmOfShiftingForm extends DDBEnricherData {

  static APPLY = "Apply the Balm";

  override get activity(): IDDBActivityData {
    return {
      name: BalmOfShiftingForm.APPLY,
      activationType: "action",
      activationCondition: "Rub a dose onto your body to change the color of your skin, hair and eyes and reshape your ears and facial features (not into a specific creature)",
      overrideActivation: true,
      targetSelf: true,
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: specialDuration("Until you finish a long rest"),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Balm of Shifting Form: Shifted Features",
        activityMatch: BalmOfShiftingForm.APPLY,
        options: {
          transfer: false,
          durationSeconds: null,
          expiry: "longRest",
          description: "Your superficial features are altered. Add double your proficiency bonus to ability checks to create a visual disguise, and you have Advantage on them.",
        },
        changes: [],
      },
    ];
  }

}
