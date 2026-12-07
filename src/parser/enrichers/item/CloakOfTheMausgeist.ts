import { DICTIONARY } from "../../../config/_module";
import DDBEnricherData from "../data/DDBEnricherData";
import { optinSkillAdvantage, setItemCastDetails } from "./_ItemActivities";

/**
 * Cloak of the Mausgeist (Grim Hollow Campaign Guide): Advantage on Wisdom (Perception) checks that
 * rely on hearing (an AC5e opt-in, or a disabled effect to enable), Advantage on saves against spells
 * and other magical effects (AC5e reads the save's source, midi-qol has its magic resistance flag;
 * without either a disabled effect to enable), and DDB's once-per-dawn Charm Person cast at DC 13.
 */
export default class CloakOfTheMausgeist extends DDBEnricherData {

  static PROTECTION = "Cloak of the Mausgeist: Magic Protection";

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const description = "Advantage on saving throws against spells and other magical effects.";
    const senses = optinSkillAdvantage(
      "Cloak of the Mausgeist: Heightened Senses",
      "prc",
      "Perception check that relies on hearing",
      "Advantage on Wisdom (Perception) checks that rely on hearing.",
    );
    // midi's flag only when the importer builds midi effects; with midi active but its effects off,
    // the AC5e or disabled native fallback still carries the protection
    if (this.useMidiAutomations) {
      return [...senses, {
        name: CloakOfTheMausgeist.PROTECTION,
        midiOnly: true,
        midiChanges: [helper.customChange("1", 20, "flags.midi-qol.magicResistance.all")],
        options: { transfer: true, durationSeconds: null, expiry: null, description },
      }];
    }
    return [
      ...senses,
      {
        name: CloakOfTheMausgeist.PROTECTION,
        ac5eOnly: true,
        ac5eChanges: [helper.ac5eChange("isSpell || isMagical", 20, "flags.automated-conditions-5e.save.advantage")],
        options: { transfer: true, durationSeconds: null, expiry: null, description },
      },
      {
        name: CloakOfTheMausgeist.PROTECTION,
        ac5eNever: true,
        changes: DICTIONARY.actor.abilities.map((ability) => helper.abilitySaveRollModeChange(ability.value, helper.ADVANTAGE)),
        options: { transfer: true, disabled: true, durationSeconds: null, expiry: null, description: `${description} Enable this effect for a qualifying save.` },
      },
    ];
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, { "Charm Person": { dc: 13 } });
  }

}
