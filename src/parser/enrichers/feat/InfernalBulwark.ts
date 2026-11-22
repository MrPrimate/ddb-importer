import DDBEnricherData from "../data/DDBEnricherData";
import Generic from "./Generic";
import { chosenAbility } from "./_ChosenAbility";

const ABILITIES = [
  { key: "con", label: /constitution/i, name: "Constitution" },
  { key: "cha", label: /charisma/i, name: "Charisma" },
];

/**
 * D&D Beyond Drops Infernal Bulwark. Devil's Flesh: with no armor and no Shield, base AC is 10 plus
 * the Dexterity modifier plus the modifier of the ability the feat increased (an AC formula dnd5e
 * skips while armor or a Shield is equipped). Without a recorded pick there is one formula effect
 * per ability, both off, for the player to turn on the right one. Vengeful Surge is DDB's action,
 * fixed by its own enricher. Infernal Protection's Armor of Agathys is DDB's spell grant; its level
 * 2 Fire version is description only. Extends Generic so DDB's action-matched activities still
 * build on the feat.
 */
export default class InfernalBulwark extends Generic {

  override get effects(): IDDBEffectHint[] {
    if (this.isAction) return [];
    const chosen = chosenAbility(this, ABILITIES);
    return (chosen ? [chosen] : ABILITIES).map((ability) => ({
      name: chosen ? "Devil's Flesh" : `Devil's Flesh (${ability.name})`,
      options: {
        transfer: true,
        disabled: !chosen,
        durationSeconds: null,
        expiry: null,
        description: `While you aren't wearing armor or wielding a Shield, your base Armor Class equals 10 plus your Dexterity modifier plus your ${ability.name} modifier.`,
      },
      changes: [
        DDBEnricherData.ChangeHelper.acUnarmoredFormulaAddChange(`10 + @abilities.dex.mod + @abilities.${ability.key}.mod`, 20, true),
      ],
    }));
  }

}
