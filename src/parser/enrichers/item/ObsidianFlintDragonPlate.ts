import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Obsidian Flint Dragon Plate: +2 AC and poison resistance (DDB's modifiers), and Advantage on
 * ability checks and saving throws to avoid or end the grappled condition on yourself. With AC5e
 * that is an opt-in on checks and saves; without it a disabled effect giving Advantage on Athletics
 * and Acrobatics checks and Strength and Dexterity saves, to enable for a grapple.
 */
export default class ObsidianFlintDragonPlate extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const name = "Obsidian Flint Dragon Plate: Slip the Grapple";
    const when = "To avoid or end the grappled condition on yourself";
    const description = "Advantage on ability checks and saving throws made to avoid or end the grappled condition on yourself.";
    return [
      {
        name,
        ac5eOnly: true,
        ac5eChanges: ["check", "save"].map((roll) =>
          helper.ac5eChange(`optin; name=${name}; description=${when}`, 20, `flags.automated-conditions-5e.${roll}.advantage`),
        ),
        options: { transfer: true, durationSeconds: null, expiry: null, description },
      },
      {
        name,
        ac5eNever: true,
        changes: [
          helper.skillRollModeChange("ath", helper.ADVANTAGE),
          helper.skillRollModeChange("acr", helper.ADVANTAGE),
          helper.abilitySaveRollModeChange("str", helper.ADVANTAGE),
          helper.abilitySaveRollModeChange("dex", helper.ADVANTAGE),
        ],
        options: { transfer: true, disabled: true, durationSeconds: null, expiry: null, description: `${description} Enable this effect for a qualifying check or save.` },
      },
    ];
  }

}
