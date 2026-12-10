import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Horn of the Hrimthursar (Northlands Worldbook), once per dawn: a 60-foot Cone of freezing wind,
 * 4d6 Cold and Incapacitated until the start of your next turn; a DC 15 Constitution save halves
 * the damage and negates the condition (the parse took no damage on a success and gave the
 * condition no end).
 */
export default class HornOfTheHrimthursar extends DDBEnricherData {

  static BLAST = "Freezing Wind";

  override get activity(): IDDBActivityData {
    return {
      name: HornOfTheHrimthursar.BLAST,
      activationType: "action",
      overrideActivation: true,
      data: { duration: instantDuration() } as Partial<I5eActivity>,
    };
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Freezing Wind: Incapacitated",
      activityMatch: HornOfTheHrimthursar.BLAST,
      statuses: ["Incapacitated"],
      options: { transfer: false, durationSeconds: 6, expiry: "sourceStart", description: "Incapacitated by the Horn of the Hrimthursar's freezing wind until the start of the horn blower's next turn." },
    }];
  }

  override get override(): IDDBOverrideData {
    return {
      func: () => {
        for (const activity of Object.values(this.data.system.activities ?? {}) as I5eActivity[]) {
          if (activity.type === "save") foundry.utils.setProperty(activity, "damage.onSave", "half");
        }
      },
    };
  }

}
