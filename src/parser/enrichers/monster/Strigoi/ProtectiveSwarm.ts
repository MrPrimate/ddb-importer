import { activityDuration, specialActivation } from "../../data/ActivityShapes";
import PlacedZone from "../Generic/PlacedZone";

/**
 * The swarm is the generic placed zone that follows the strigoi. "Whenever the swarm enters a
 * creature's space" counts the area arriving on a creature as well as a creature walking in, so
 * every enter fires the save; "lasts for 1 minute or until the strigoi's Concentration on it ends"
 * is the placing activity's duration, so the area ends with the concentration.
 */
export default class ProtectiveSwarm extends PlacedZone {

  get minutes(): string | null {
    return (/\blasts for (\d+) minutes? or until [^.]*\bConcentration\b/i).exec(this.text)?.[1] ?? null;
  }

  get swarmEnters(): boolean {
    return (/\bWhenever the swarm enters a creature's space\b/i).test(this.text);
  }

  override get behaviors(): I5eActivityBehavior[] {
    if (!this.swarmEnters) return super.behaviors;
    return super.behaviors.map((behavior) => (behavior.type === "ddbMacro"
      ? { ...behavior, config: { ...behavior.config, enterOn: "any" } }
      : behavior));
  }

  /** The region's save names the swarm reaching a creature as well. */
  override get additionalActivities(): IDDBAdditionalActivity[] {
    const activities = super.additionalActivities;
    if (!this.swarmEnters) return activities;
    return activities.map((activity) => (activity.init?.name === this.triggerName && activity.build?.activationOverride
      ? {
        ...activity,
        build: {
          ...activity.build,
          activationOverride: specialActivation("The swarm enters a creature's space, or a creature enters it or ends its turn there"),
        },
      }
      : activity));
  }

  override get activity(): IDDBActivityData {
    const activity = super.activity;
    const minutes = this.minutes;
    if (!this.isZone || !minutes) return activity;
    return {
      ...activity,
      data: { ...activity.data, duration: activityDuration({ value: minutes, units: "minute", concentration: true }) },
    };
  }

}
