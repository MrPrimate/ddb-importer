import { DICTIONARY } from "../../../config/_module";
import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Moonstone Banded Armor (Book of Ebon Tides), every armor record: Advantage on saving throws against
 * spells and effects involving radiant, cold or necrotic damage, an AC5e opt-in on every save, and
 * without AC5e a disabled transfer effect to enable for a qualifying save.
 */
export default class MoonstoneBandedArmor extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const name = "Moonstone Banded Armor: Moonlight Ward";
    const description = "Advantage on saving throws against spells and effects involving radiant, cold, or necrotic damage.";
    return [
      {
        name,
        ac5eOnly: true,
        ac5eChanges: [
          helper.ac5eChange(`optin; name=${name}; description=Save against a spell or effect involving radiant, cold, or necrotic damage`, 20, "flags.automated-conditions-5e.save.advantage"),
        ],
        options: { transfer: true, description },
      },
      {
        name,
        ac5eNever: true,
        // per ability: dnd5e drops a mode on rolls.ability.save for actors without stored roll data
        changes: DICTIONARY.actor.abilities.map((ability) => helper.abilitySaveRollModeChange(ability.value, helper.ADVANTAGE)),
        options: { transfer: true, disabled: true, description: `${description} Enable this effect for a qualifying save.` },
      },
    ];
  }

}
