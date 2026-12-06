import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Noisemaker (Grim Hollow): thrown as a Utilize action into a space within 60 feet, its noise forces
 * a DC 10 Wisdom save on creatures with an Intelligence of 3 or less within 60 feet of it, Frightened
 * for 1 minute on a failure. Another creature can end the fear with a DC 20 Wisdom (Animal Handling)
 * or Charisma (Persuasion) check as an Influence action (DDB's check, renamed). The device is not
 * used up, so DDB's single use is cleared.
 */
export default class Noisemaker extends DDBEnricherData {

  static THROW = "Throw Noisemaker";

  override get activity(): IDDBActivityData {
    return {
      name: Noisemaker.THROW,
      primaryOnly: true,
      noConsumeTargets: true,
      activationType: "action",
      activationCondition: "Utilize action. Only creatures with an Intelligence of 3 or less make the save",
      data: {
        range: { value: "60", units: "ft", special: "", override: true },
        target: {
          override: true,
          prompt: true,
          affects: { count: "", type: "creature", choice: false, special: "Intelligence 3 or less" },
          template: { count: "1", contiguous: false, type: "sphere", size: "60", width: "", height: "", units: "ft" },
        },
        duration: { value: "1", units: "minute", special: "", override: true },
      },
    };
  }

  override get override(): IDDBOverrideData {
    return { data: { system: { uses: { max: "", spent: 0, recovery: [] } } } };
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Noisemaker: Frightened",
      statuses: ["Frightened"],
      activityMatch: Noisemaker.THROW,
      options: {
        transfer: false,
        durationSeconds: 60,
        description: "You are &Reference[Frightened] for 1 minute. Another creature you can see or hear can end it with a DC 20 Wisdom (Animal Handling) or Charisma (Persuasion) check as an Influence action.",
      },
    }];
  }

  override async cleanup(): Promise<void> {
    for (const activity of Object.values(this.data.system.activities ?? {}) as I5eActivity[]) {
      foundry.utils.setProperty(activity, "consumption.targets", []);
      if (activity.type !== "check") continue;
      activity.name = "End the Fear";
      activity.activation = { type: "action", value: 1, condition: "Influence action, by another creature the Frightened creature can see or hear", override: true };
      activity.duration = { value: "", units: "inst", special: "", override: true } as I5eActivity["duration"];
    }
  }

}
