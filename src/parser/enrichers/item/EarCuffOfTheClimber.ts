import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Ear Cuff of the Climber (The Griffon's Saddlebag: Book Two): while worn, an ability check to climb
 * treats a d20 roll of 7 or lower as an 8: an AC5e opt-in on Athletics, or without AC5e a disabled
 * minimum roll (it would cover every Athletics check) to enable for a climbing check.
 */
export default class EarCuffOfTheClimber extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    const climbing = "When you make an ability check to climb, you can treat a d20 roll of 7 or lower as an 8.";
    return [
      {
        name: "Ear Cuff of the Climber: Climbing",
        ac5eOnly: true,
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange(
            "modifier=min8; optin; name=Climbing; description=An ability check to climb; skill.ath",
            20,
            "flags.automated-conditions-5e.skill.modifier",
          ),
        ],
        options: { transfer: true, durationSeconds: null, expiry: null, description: climbing },
      },
      {
        name: "Ear Cuff of the Climber: Climbing",
        ac5eNever: true,
        changes: [DDBEnricherData.ChangeHelper.upgradeChange("8", 20, "system.skills.ath.roll.min")],
        options: { transfer: true, disabled: true, durationSeconds: null, expiry: null, description: `${climbing} Enable this effect for a climbing check.` },
      },
    ];
  }

}
