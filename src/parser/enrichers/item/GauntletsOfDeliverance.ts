import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { specialDuration } from "../data/ActivityShapes";

/**
 * Gauntlets of Deliverance (The Griffon's Saddlebag: Book Two): when you magically cure a creature
 * of blindness, deafness, disease or poison, the gauntlets can contain the condition (one at a time;
 * a new one replaces the old). A bonus action touch then forces a DC 13 Constitution save: on a
 * failure the target suffers the stored condition until the end of your next turn (one applied
 * effect per condition; a disease has no status, so its effect only describes it). Either way the
 * stored condition is spent.
 */
export default class GauntletsOfDeliverance extends DDBEnricherData {

  static RELEASE = "Release the Stored Condition";

  override get activity(): IDDBActivityData {
    return {
      name: GauntletsOfDeliverance.RELEASE,
      activationType: "bonus",
      activationCondition: "While the gauntlets contain a condition, touch a creature; the stored condition is lost whether it succeeds or fails",
      overrideActivation: true,
      data: {
        duration: specialDuration("Until the end of your next turn"),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Contain a Condition", {
        condition: "When you magically cure a creature of blindness, deafness, disease or poison: the sigils contain it instead of destroying it. The gauntlets hold one condition; containing another loses the first",
      }),
    ];
  }

  override get clearAutoStatusEffect(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    const options: IDDBEffectOptions = { transfer: false, durationSeconds: 6, expiry: "sourceEnd" };
    const stored = (condition: string, statuses: string[], description: string): IDDBEffectHint => ({
      name: `Stored Condition: ${condition}`,
      activityMatch: GauntletsOfDeliverance.RELEASE,
      statuses,
      options: { ...options, description: `${description} Lasts until the end of the gauntlets' wearer's next turn.` },
    });
    return [
      stored("Blinded", ["Blinded"], "Blinded by the condition passed from the Gauntlets of Deliverance."),
      stored("Deafened", ["Deafened"], "Deafened by the condition passed from the Gauntlets of Deliverance."),
      stored("Poisoned", ["Poisoned"], "Poisoned by the condition passed from the Gauntlets of Deliverance."),
      stored("Disease", [], "Suffers the effects of the disease passed from the Gauntlets of Deliverance."),
    ];
  }

}
