import DDBEnricherData from "../data/DDBEnricherData";

/**
 * "Treat a d20 roll of 9 or lower as a 10" on Perception checks: a minimum d20 result, raised rather
 * than added so it cannot stack with another minimum (Reliable Talent) to 20.
 */
export default class HunterSense extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Hunter Sense",
        options: {
          durationSeconds: 60,
        },
        changes: [
          DDBEnricherData.ChangeHelper.upgradeChange("10", 20, "system.skills.prc.roll.min"),
        ],
      },
    ];
  }

}
