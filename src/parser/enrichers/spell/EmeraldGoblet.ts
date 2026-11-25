import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Each creature that drinks from the goblet gains the day's protection: darkvision extended by 30
 * feet (30 feet without it, so an add), and an AC5e opt-in for the Advantage on checks to gather
 * food in the Shadow Realm. The protection against shadow corruption is text.
 */
export default class EmeraldGoblet extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        target: {
          override: true,
          prompt: true,
          affects: { count: "", type: "creature", choice: false, special: "Each creature that drinks from the goblet" },
          template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" },
        },
      },
    };
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Emerald Goblet",
        activityMatch: "Cast",
        options: {
          durationSeconds: 86400,
          description: "Protected against shadow corruption. Darkvision out to 30 feet, or your darkvision extends by 30 feet, and Advantage on checks made to gather food within the Shadow Realm.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.unsignedAddChange("30", 20, "system.attributes.senses.ranges.darkvision"),
        ],
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange(
            "optin; name=Emerald Goblet; description=Check made to gather food within the Shadow Realm",
            20,
            "flags.automated-conditions-5e.check.advantage",
          ),
        ],
      },
    ];
  }

}
