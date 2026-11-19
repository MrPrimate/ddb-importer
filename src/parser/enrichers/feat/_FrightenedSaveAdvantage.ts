import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Feats granting Advantage on saving throws to avoid or end the Frightened condition. DDB's
 * advantage modifier is restricted ("Against the Frightened condition") and emits nothing. With
 * AC5e, a save against an activity that applies Frightened gets Advantage automatically; a save to
 * end the condition is an opt-in, since nothing in an end-of-turn save names the condition it ends.
 * DDB's actions are kept.
 */
export default abstract class _FrightenedSaveAdvantage extends DDBEnricherData {

  /** The effect's name, the feature granting the advantage. */
  abstract get effectName(): string;

  override get useDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    if (this.isAction) return [];
    return [
      {
        name: this.effectName,
        ac5eOnly: true,
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange("riderStatuses.frightened", 20, "flags.automated-conditions-5e.save.advantage"),
          DDBEnricherData.ChangeHelper.ac5eChange(
            `optin; name=${this.effectName}; description=A saving throw to end the Frightened condition; rollingActor.statuses.frightened && !riderStatuses.frightened`,
            20,
            "flags.automated-conditions-5e.save.advantage",
          ),
        ],
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: "Advantage on saving throws to avoid or end the Frightened condition.",
        },
      },
    ];
  }

}
