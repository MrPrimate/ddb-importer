import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Grim Hollow Iron Gut. Quick to Recover is DDB's action. DDB's two advantages are restricted and
 * emit nothing. With AC5e, saves that would apply the Poisoned condition get Advantage, and saves
 * to end it are an opt-in (nothing in an end-of-turn save names the condition it ends), as is the
 * Survival check to forage.
 */
export default class IronGut extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get useDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Iron Gut",
        ac5eOnly: true,
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange("riderStatuses.poisoned", 20, "flags.automated-conditions-5e.save.advantage"),
          DDBEnricherData.ChangeHelper.ac5eChange(
            "optin; name=Inured to Poison; description=A saving throw to end the Poisoned condition; rollingActor.statuses.poisoned && !riderStatuses.poisoned",
            20,
            "flags.automated-conditions-5e.save.advantage",
          ),
          DDBEnricherData.ChangeHelper.ac5eChange(
            "optin; skill.sur; name=Everything Looks Delicious; description=A check to forage for food",
            20,
            "flags.automated-conditions-5e.skill.advantage",
          ),
        ],
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: "Advantage on saving throws to avoid or end the Poisoned condition, and on Wisdom (Survival) checks to forage for food.",
        },
      },
    ];
  }

}
