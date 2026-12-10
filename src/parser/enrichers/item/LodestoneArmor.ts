import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Lodestone Armor (Grim Hollow Campaign Guide): a Bonus Action enhances its polarity for 1 minute,
 * +1 to Armor Class and -5 feet of Speed; using it again while active adds another +1 and -5 feet,
 * up to +4 and -20 feet, after which it can't be activated until the duration ends. One applied
 * effect per step: apply the next one and remove the previous.
 */
export default class LodestoneArmor extends DDBEnricherData {

  static POLARITY = "Magnetic Polarity";

  override get activity(): IDDBActivityData {
    return {
      name: LodestoneArmor.POLARITY,
      activationType: "bonus",
      activationCondition: "Each use while active raises the bonus by 1 and the Speed reduction by 5 feet, to a maximum of +4 and 20 feet; at the maximum you can't activate it again until the duration ends",
      overrideActivation: true,
      targetSelf: true,
      rangeSelf: true,
      noTemplate: true,
      noConsumeTargets: true,
      data: { duration: activityDuration({ units: "minute", value: "1" }) },
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [1, 2, 3, 4].map((step) => ({
      name: `${LodestoneArmor.POLARITY} +${step}`,
      activityMatch: LodestoneArmor.POLARITY,
      changes: [
        helper.unsignedAddChange(`${step}`, 20, "system.attributes.ac.bonus"),
        helper.movementBonusChange(`-${step * 5}`),
      ],
      options: {
        transfer: false,
        durationSeconds: 60,
        description: `+${step} bonus to Armor Class and your Speed is reduced by ${step * 5} feet. Apply the next step on each further use and remove this one; the duration runs from the first use.`,
      },
    }));
  }

}
