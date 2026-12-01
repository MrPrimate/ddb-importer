import _Warlord from "./_Warlord";

/**
 * Noble's Presence level 7. Leadership Dice (up to the per-turn limit) cast Bless or Heroism at a
 * level equal to the dice spent, without material components. DDB's slot-less copies of the spells
 * are dropped by FEATURE_SPELLS_IGNORE in favour of these casts.
 */
export default class WordsOfConviction extends _Warlord {

  override get type(): IDDBActivityType | null {
    return _Warlord.ACTIVITY_TYPES.NONE;
  }

  override get useDefaultAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      ..._Warlord.diceCastActivities("Bless", { ability: "cha", noMaterial: true }),
      ..._Warlord.diceCastActivities("Heroism", { ability: "cha", noMaterial: true }),
    ];
  }

}
