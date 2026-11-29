import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Crystal Ball: cast Scrying (save DC 17) at will, as the SRD. DDB's text for the plain
 * ball also prints the legendary variants, whose "can't be used again until the next dawn" made the
 * parser give its Scrying cast one use per dawn; the cast is unlimited again here.
 */
export default class CrystalBall extends DDBEnricherData {

  override async cleanup(): Promise<void> {
    const activities = (this.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {};
    for (const activity of Object.values(activities)) {
      if (activity.type !== "cast") continue;
      activity.uses = { spent: 0, max: "", recovery: [] };
      foundry.utils.setProperty(activity, "consumption.targets", (activity.consumption?.targets ?? [])
        .filter((target) => target.type !== "activityUses"));
    }
  }

}
