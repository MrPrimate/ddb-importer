import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Manual of Occult Anatomy (Monsters of Drakkenheim), one record per rarity: used as the
 * Spellcasting Focus for your Warlock spells it adds +1 (Rare), +2 (Very Rare) or +3 (Legendary) to
 * their spell attack rolls and save DCs. DDB's modifiers raised every spell. The attack bonus is a
 * dnd5e rule bonus filtered to Warlock spells; dnd5e has no save DC bonus limited to one class, so
 * the DC is an AC5e modifyDC on Warlock spells, and without AC5e a disabled effect raising every
 * spell save DC, to enable while casting Warlock spells through the manual. The effects follow the equipped manual, which stands in
 * for using it as the focus. The Eldritch Invocation it holds is chosen by hand.
 */
export default class ManualOfOccultAnatomy extends DDBEnricherData {

  static BONUS: Record<string, number> = { "Rare": 1, "Very Rare": 2, "Legendary": 3 };

  static PROXY = " Equipping the manual stands in for using it as your focus: unequip it while you cast Warlock spells through another focus.";

  get bonus(): number | null {
    const name = this.ddbParser?.originalName ?? this.data.name;
    const rarity = (/\(([^)]+)\)$/).exec(name)?.[1];
    return rarity ? (ManualOfOccultAnatomy.BONUS[rarity] ?? null) : null;
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    const bonus = this.bonus;
    if (!bonus) return [];
    const helper = DDBEnricherData.ChangeHelper;
    const warlock = DDBEnricherData.classIdentifier("Warlock");
    const name = "Manual of Occult Anatomy";
    const dcName = `${name}: Warlock Spell DCs`;
    return [
      {
        name,
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: `+${bonus} to spell attack rolls of your Warlock spells while you use the manual as your Spellcasting Focus.${ManualOfOccultAnatomy.PROXY}`,
        },
        changes: [
          helper.ruleBonusChange("attack", `${bonus}`, {
            conditions: [helper.SPELL_ATTACK_FILTER, helper.classSpellFilter(warlock)],
          }),
        ],
      },
      {
        name: dcName,
        ac5eOnly: true,
        options: { transfer: true, durationSeconds: null, expiry: null, description: `+${bonus} to the saving throw DCs of your Warlock spells while you use the manual as your Spellcasting Focus.${ManualOfOccultAnatomy.PROXY}` },
        ac5eChanges: [
          helper.ac5eChange(`bonus=${bonus}; isSpell && item.classIdentifier === '${warlock}'`, 20, "flags.automated-conditions-5e.save.modifyDC"),
        ],
      },
      {
        name: dcName,
        ac5eNever: true,
        options: {
          transfer: true,
          disabled: true,
          durationSeconds: null,
          expiry: null,
          description: `+${bonus} to the saving throw DCs of your Warlock spells while you use the manual as your Spellcasting Focus. dnd5e can't limit a save DC bonus to one class's spells, so this raises every spell save DC: enable it while casting a Warlock spell through the manual, and disable it again afterwards.`,
        },
        changes: [helper.signedAddChange(`${bonus}`, 20, "system.bonuses.spell.dc")],
      },
    ];
  }

}
