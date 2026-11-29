import DDBEnricherData from "../data/DDBEnricherData";

/**
 * The imbued wood foci (Wayfinder's Guide to Eberron / Eberron: Rising from the Last War): a
 * spellcasting focus whose spells of its wood's damage type gain +1 to one damage roll when cast
 * through it. Whether a spell goes through the focus (it needs a material or focus component) is
 * the player's call, so with AC5e it is an opt-in on a qualifying spell's damage roll; without AC5e
 * a disabled rule bonus (spell damage of those types) to enable for such a spell.
 */
export default class ImbuedWoodFocus extends DDBEnricherData {

  static WOODS: Record<string, string[]> = {
    "Fernian Ash": ["fire"],
    "Irian Rosewood": ["radiant"],
    "Kythrian Manchineel": ["acid", "poison"],
    "Lamannian Oak": ["lightning", "thunder"],
    "Mabaran Ebony": ["necrotic"],
    "Risian Pine": ["cold"],
    "Shavarran Birch": ["force"],
    "Xorian Wenge": ["psychic"],
  };

  get damageTypes(): string[] {
    const name = this.ddbParser?.originalName ?? this.name ?? "";
    const wood = Object.keys(ImbuedWoodFocus.WOODS).find((key) => name.startsWith(key));
    return wood ? ImbuedWoodFocus.WOODS[wood] : [];
  }

  override get effects(): IDDBEffectHint[] {
    const types = this.damageTypes;
    if (types.length === 0) return [];
    const name = "Imbued Wood Focus";
    const description = `+1 to one damage roll of a spell dealing ${types.join(" or ")} damage you cast using this item as your spellcasting focus.`;
    const typeCondition = types.map((type) => `damageTypes.${type}`).join(" || ");
    return [
      {
        name,
        ac5eOnly: true,
        options: { transfer: true, durationSeconds: null, expiry: null, description },
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange(
            // typed, so AC5e adds it as that damage rather than as the spell's first damage part
            `bonus=1[${types.join(", ")}]; optin; isSpell && (${typeCondition}); name=${name}; description=A spell cast using this focus`,
            20,
            "flags.automated-conditions-5e.damage.bonus",
          ),
        ],
      },
      {
        name,
        ac5eNever: true,
        options: { transfer: true, disabled: true, durationSeconds: null, expiry: null, description: `${description} Enable this effect for such a spell.` },
        changes: [
          DDBEnricherData.ChangeHelper.ruleBonusChange("damage", "1", {
            conditions: [
              DDBEnricherData.ChangeHelper.SPELL_FILTER,
              { k: "roll.damage.type", o: "in", v: types },
            ],
          }),
        ],
      },
    ];
  }

}
