import DDBEnricherData from "../data/DDBEnricherData";
import { setItemCastCharges } from "./_ItemActivities";

/**
 * Charm of Plant Command (Ghosts of Saltmarsh): 3 charges back at dawn; 1 casts speak with plants
 * as an action, and for the spell's duration Charisma checks to influence plants have Advantage.
 * The cast is the one read from the description, in place of the description utility. The
 * Advantage is an AC5e opt-in on Charisma checks, and without AC5e a disabled toggle.
 */
export default class CharmOfPlantCommand extends DDBEnricherData {

  static SPELL = "Speak with Plants";

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const name = "Charm of Plant Command";
    const description = "Advantage on Charisma checks to influence plants while the charm's speak with plants lasts.";
    return [
      {
        name,
        ac5eOnly: true,
        ac5eChanges: [
          helper.ac5eChange(`optin; ability.cha; name=${name}; description=Influencing plants during the charm's speak with plants`, 20, "flags.automated-conditions-5e.check.advantage"),
        ],
        options: { transfer: true, durationSeconds: null, expiry: null, description },
      },
      {
        name,
        ac5eNever: true,
        changes: [helper.abilityCheckRollModeChange("cha", helper.ADVANTAGE)],
        options: { transfer: true, disabled: true, durationSeconds: null, expiry: null, description: `${description} Enable this effect for such a check.` },
      },
    ];
  }

  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data as { system?: { activities?: Record<string, I5eActivity> } }, [
      { spell: CharmOfPlantCommand.SPELL, charges: 1 },
    ]);
  }

}
