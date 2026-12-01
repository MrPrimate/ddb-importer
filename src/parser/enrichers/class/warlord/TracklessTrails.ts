import _Warlord from "./_Warlord";

/**
 * Packleader's Presence level 7. Two Leadership Dice cast Pass without Trace without material
 * components, Wisdom as the spellcasting ability (as Nature's Gift sets). DDB's slot-less copy of
 * the spell is dropped by FEATURE_SPELLS_IGNORE in favour of this cast.
 */
export default class TracklessTrails extends _Warlord {

  override get type(): IDDBActivityType | null {
    return _Warlord.ACTIVITY_TYPES.CAST;
  }

  override get activity(): IDDBActivityData {
    return _Warlord.castHint("Pass without Trace", { ability: "wis", level: 2, dice: 2, noMaterial: true });
  }

}
