import DDBEnricherData from "../data/DDBEnricherData";
import { setItemCastDetails, setItemCastUses } from "./_ItemActivities";
import { actionActivation } from "../data/ActivityShapes";

/**
 * Crown of the Mindmaster Matriarch (The Griffon's Saddlebag: Book Two), for a wizard: casts
 * telepathic bond with an action at will (DDB's parse gave it a daily use), and dominate person
 * with your spell save DC once per dawn. A creature failing that save is affected for the spell's
 * duration, and for 24 hours after it ends you have Advantage on Charisma checks to interact with it
 * (an AC5e opt-in, or a disabled effect without AC5e), until you or an ally damages it. A target
 * linked by your telepathic bond has Disadvantage on the save (by hand).
 */
export default class CrownOfTheMindmasterMatriarch extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const name = "Mindmaster's Sway";
    const description = "Advantage on Charisma checks to interact with a creature that failed its save against the crown's dominate person, for 24 hours after the spell ends, until you or an ally deals damage to it.";
    return [
      {
        name,
        ac5eOnly: true,
        ac5eChanges: [
          helper.ac5eChange(`optin; ability.cha; name=${name}; description=Charisma check to interact with a creature you dominated with the crown`, 20, "flags.automated-conditions-5e.check.advantage"),
        ],
        options: { transfer: true, durationSeconds: null, expiry: null, description },
      },
      {
        name,
        ac5eNever: true,
        changes: [helper.abilityCheckRollModeChange("cha", helper.ADVANTAGE)],
        options: { transfer: true, disabled: true, durationSeconds: null, expiry: null, description: `${description} Enable this effect for a qualifying check.` },
      },
    ];
  }

  override async cleanup(): Promise<void> {
    setItemCastUses(this.data, { unlimited: ["Rary's Telepathic Bond", "Telepathic Bond"], limited: ["Dominate Person"] });
    setItemCastDetails(this.data, {
      "Dominate Person": {
        activation: actionActivation("With your spell save DC. A target linked to you by your telepathic bond has Disadvantage on the save; on a failed save, you have Advantage on Charisma checks to interact with it for 24 hours after the spell ends, until you or an ally damages it"),
      },
    });
  }

}
