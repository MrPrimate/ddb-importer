import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Aereni Mask (Exploring Eberron): the mask is imbued with two skills when it is made, and an
 * ability check using either of them can add 1d4. The skills are the GM's choice, so the bonus is an
 * AC5e opt-in on any check (naming the condition), and without AC5e a disabled transfer effect adding
 * 1d4 to ability checks, to enable for a qualifying check. DDB's own change added 1d4 to every check
 * through `system.rolls.ability.check.bonus`.
 */
export default class AereniMask extends DDBEnricherData {

  static NAME = "Aereni Mask";

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const description = "When you make an ability check using either of the mask's two skills, you can roll 1d4 and add the number rolled to the check.";
    return [
      {
        name: AereniMask.NAME,
        ac5eOnly: true,
        ac5eChanges: [
          helper.ac5eChange(`bonus=1d4; optin; name=${AereniMask.NAME}; description=A check using one of the mask's two skills`, 20, "flags.automated-conditions-5e.check.bonus"),
        ],
        options: { transfer: true, durationSeconds: null, expiry: null, description },
      },
      {
        name: AereniMask.NAME,
        ac5eNever: true,
        changes: [helper.unsignedAddChange("1d4", 20, "system.rolls.ability.check.bonus")],
        options: { transfer: true, disabled: true, durationSeconds: null, expiry: null, description: `${description} Enable this effect for a qualifying check.` },
      },
    ];
  }

}
