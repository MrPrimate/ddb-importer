import _Warlord from "./_Warlord";

/**
 * Dancer's Presence level 1. Performance proficiency or expertise (DDB's choice), and an AC of
 * 10 + Dexterity + Charisma while wearing no armor and carrying no shield. DDB's modifier becomes a
 * plain AC formula with neither gate, so dnd5e would pick it over armor or add a shield to it; the
 * formula is rebuilt with both gates and DDB's auto effect cleared. The choice option documents
 * route here by NAME_HINTS.
 */
export default class DancersGrace extends _Warlord {

  override get type(): IDDBActivityType | null {
    return _Warlord.ACTIVITY_TYPES.NONE;
  }

  // DDB's auto effect for this feature holds only the ungated AC formula (the Performance pick is
  // a proficiency, not an effect), so clearing it loses nothing
  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Dancer's Grace",
        options: {
          transfer: true,
          description: "While you aren't wearing armor or carrying a shield, your AC is 10 + your Dexterity modifier + your Charisma modifier.",
        },
        changes: [
          _Warlord.ChangeHelper.acUnarmoredFormulaAddChange("10 + @abilities.dex.mod + @abilities.cha.mod", 15, true),
        ],
      },
    ];
  }

}
