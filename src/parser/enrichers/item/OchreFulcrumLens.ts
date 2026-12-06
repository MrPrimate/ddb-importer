import DDBEnricherData from "../data/DDBEnricherData";
import { fulcrumInfuseAttack } from "./_FulcrumLens";

/**
 * Ochre Fulcrum Lens (Abomination Vaults): psychic Resistance and Sleep (level 5) once per dusk
 * (DDB's). Advantage on saves against Enchantment spells and to avoid or end the Charmed and
 * Frightened conditions: an AC5e condition on the spell's school and the conditions a save would
 * impose (by hand without AC5e). Infuse Nhimbaloth's Despair is a +6 melee attack, which
 * DDB's parse made a utility.
 */
export default class OchreFulcrumLens extends DDBEnricherData {

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [fulcrumInfuseAttack("Infuse Nhimbaloth's Despair", "6")];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Ochre Fulcrum Lens: Lassitude",
        ac5eOnly: true,
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange("item.school === 'enc' || riderStatuses.charmed || riderStatuses.frightened", 20, "flags.automated-conditions-5e.save.advantage"),
        ],
        options: {
          transfer: true,
          description: "Advantage on saving throws against Enchantment spells, and to avoid or end the Charmed or Frightened conditions.",
        },
      },
    ];
  }

}
