import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * The hit deals only the maul's bludgeoning damage. The fire and necrotic damage come from the
 * eruption's save, once per turn, so they are kept off the attack.
 */
export default class HeatedMaul extends _MonsterFeatureSupport {

  override get activity(): IDDBActivityData | null {
    return (/\bmust succeed on a DC \d+ \w+ saving throw or take\b/i).test(this.text)
      ? { primaryOnly: true, removeDamageParts: true }
      : null;
  }

  override async cleanup(): Promise<void> {
    for (const activity of this.activities) {
      if (activity.type === "save" && activity.activation) {
        activity.activation = { ...activity.activation, condition: "Once per turn, when the maul erupts with flames on a hit" };
      }
    }
  }

}
