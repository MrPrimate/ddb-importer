import _Warlord from "./_Warlord";

/**
 * Packleader's Presence level 18. Five chosen Druid spells of 4th level or lower are cast with as
 * many Leadership Dice as the spell's level, Wisdom as the spellcasting ability; casting one lets
 * the warlord make one weapon attack as a Bonus Action (DDB's action, kept). The spells are read
 * from the character, so a munched feature has no casts; FEATURE_SPELLS_IGNORE drops DDB's
 * slot-less copies in favour of these casts.
 */
export default class WarlordOfTheWilds extends _Warlord {

  override get useDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get addToDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get type(): IDDBActivityType | null {
    return this.isAction ? _Warlord.ACTIVITY_TYPES.UTILITY : _Warlord.ACTIVITY_TYPES.NONE;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.isAction) return [];
    return this.chosenFeatureSpells().map((spell) => ({
      init: {
        name: spell.name,
        type: _Warlord.ACTIVITY_TYPES.CAST,
        id: _Warlord.castId(spell.name, spell.level),
      },
      build: {
        generateSpell: true,
        generateConsumption: false,
      },
      overrides: _Warlord.castHint(spell.name, { ability: "wis", level: spell.level, dice: spell.level }),
    }));
  }

}
