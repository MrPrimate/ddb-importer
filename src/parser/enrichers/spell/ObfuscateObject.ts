import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Advantage on Sleight of Hand checks to hide the obscured objects (one, two at 5th level, three at
 * 11th, four at 17th), as an AC5e opt-in on the caster since the Advantage is only for hiding them.
 */
export default class ObfuscateObject extends DDBEnricherData {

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
          affects: {
            count: "1",
            type: "object",
            choice: false,
            special: "Two at 5th level, three at 11th, four at 17th; no larger than a shortsword, on your person, held or unattended",
          },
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
        name: "Obfuscate Object",
        activityMatch: "Cast",
        options: {
          description: "While you are in dim light, you have Advantage on Dexterity (Sleight of Hand) checks to hide the obscured objects.",
        },
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange(
            "optin; name=Obfuscate Object; description=Sleight of Hand check to hide an obscured object while you are in dim light; skill.slt",
            20,
            "flags.automated-conditions-5e.check.advantage",
          ),
        ],
      },
    ];
  }

}
