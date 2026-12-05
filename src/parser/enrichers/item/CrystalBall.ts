import DDBEnricherData from "../data/DDBEnricherData";
import { itemCastSpellName } from "./_ItemActivities";

/**
 * Crystal Ball: cast Scrying (save DC 17) at will, as the SRD. DDB's text for the plain
 * ball also prints the legendary variants, whose "can't be used again until the next dawn" made the
 * parser give its Scrying cast one use per dawn; the cast is unlimited again here. The variants' Detect
 * Thoughts and Suggestion, which the description reader also finds, belong to those records and go.
 */
export default class CrystalBall extends DDBEnricherData {

  override async cleanup(): Promise<void> {
    const activities = (this.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {};
    for (const [id, activity] of Object.entries(activities)) {
      if (activity.type !== "cast") continue;
      if (itemCastSpellName(activity) !== "Scrying") {
        delete activities[id];
        continue;
      }
      activity.uses = { spent: 0, max: "", recovery: [] };
      foundry.utils.setProperty(activity, "consumption.targets", (activity.consumption?.targets ?? [])
        .filter((target) => target.type !== "activityUses"));
    }
  }

}
