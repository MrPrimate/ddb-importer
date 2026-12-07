import DDBEnricherData from "../data/DDBEnricherData";
import { castFallbacks, dropCastFallbacks, setItemCastDetails } from "./_ItemActivities";

const SELF_ONLY = "Targeting only yourself. Your base AC becomes 15 plus your Dexterity modifier instead of the AC the spell normally provides";

/**
 * Mageplate Cap (The Griffon's Saddlebag: Book One): 2 charges, 1 back at dawn (DDB's). A charge casts
 * mage armor on yourself only (DDB's cast, its range and target set), and that casting makes your base
 * AC 15 plus your Dexterity modifier (Platelike Armor, a disabled toggle to enable with the spell).
 */
export default class MageplateCap extends DDBEnricherData {

  static CASTS = [{ spell: "Mage Armor", charges: 1, condition: SELF_ONLY }];

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return castFallbacks(MageplateCap.CASTS);
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Mageplate Cap: Platelike Armor",
      changes: [DDBEnricherData.ChangeHelper.acUnarmoredFormulaAddChange("15 + @abilities.dex.mod")],
      options: {
        transfer: true,
        disabled: true,
        durationSeconds: null,
        expiry: null,
        description: "While mage armor cast from the cap lasts, your base AC is 15 plus your Dexterity modifier. Enable this effect alongside the spell.",
      },
    }];
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, {
      "Mage Armor": {
        activation: { type: "action", value: 1, condition: SELF_ONLY },
        range: { value: "", units: "self" },
        target: { affects: { type: "self", count: "", choice: false, special: "" }, template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" } },
      },
    });
    dropCastFallbacks(this, ["Mage Armor"]);
  }

}
