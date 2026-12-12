import _MonsterFeatureSupport from "./_MonsterFeatureSupport";
import { rangePatch, specialActivation, targetPatch } from "../../data/ActivityShapes";

/** Source-guarded activities for Animal Spirit. */
export default class AnimalSpirit extends _MonsterFeatureSupport {
  override get additionalActivities(): IDDBAdditionalActivity[] {
    const activities: IDDBAdditionalActivity[] = [];
    const hp = this.text.match(/gains (\d+) Temporary Hit Points/i);
    if (hp) {
      activities.push(
        this.extra("Temporary Hit Points", "ddbSecondaryHP01", "heal", {
          generateHealing: true,
          healingPart: this.damage(hp[1], "temphp"),
          activationOverride: specialActivation(
            "Forager only, after Animal Spirit: grant these temporary HP to the animal lord.",
          ),
          targetOverride: targetPatch({ type: "self", count: "1" }),
          rangeOverride: rangePatch({ units: "self" }),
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
