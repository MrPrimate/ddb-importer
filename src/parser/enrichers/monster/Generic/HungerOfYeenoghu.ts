import _MonsterFeatureSupport from "./_MonsterFeatureSupport";
import { specialActivation } from "../../data/ActivityShapes";

/** Source-guarded activities for Hunger of Yeenoghu. */
export default class HungerOfYeenoghu extends _MonsterFeatureSupport {
  override get additionalActivities(): IDDBAdditionalActivity[] {
    const activities: IDDBAdditionalActivity[] = [];
    const hp = this.text.match(/gains (\d+) Temporary Hit Points/i);
    if (hp) {
      activities.push(
        this.extra("Temporary Hit Points", "ddbSecondaryHP01", "heal", {
          generateHealing: true,
          healingPart: this.damage(hp[1], "temphp"),
          activationOverride: specialActivation(
            "After a failed save, grant these temporary HP to the gnoll or its chosen creature that it can see.",
          ),
        }),
      );
    }
    return activities;
  }

  override async cleanup(): Promise<void> {
    if (!(/gains (\d+) Temporary Hit Points/i).test(this.text)) return;
    // the parser reads the same temporary hit points into a heal of its own, without the condition
    const activities = this.document.system.activities as Record<string, IActivityData>;
    for (const [id, activity] of Object.entries(activities)) {
      if (activity.type !== "heal" || activity.name === "Temporary Hit Points") continue;
      const types = ("healing" in activity ? activity.healing?.types : undefined) ?? [];
      if ([...types].includes("temphp")) delete activities[id];
    }
  }
}
