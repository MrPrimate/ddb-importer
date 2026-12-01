import _Warlord from "./_Warlord";

/**
 * Noble's Presence level 18. Once per Long Rest, cast Command without a spell slot or Leadership
 * Dice, affecting every creature of the warlord's choice within range. DDB's limited-use copy of
 * the spell is dropped by FEATURE_SPELLS_IGNORE in favour of this cast.
 */
export default class GrandDecree extends _Warlord {

  override get type(): IDDBActivityType | null {
    return _Warlord.ACTIVITY_TYPES.CAST;
  }

  override get activity(): IDDBActivityData {
    return {
      ..._Warlord.castHint("Command", { ability: "cha", level: 1 }),
      addItemConsume: true,
      overrideTarget: true,
      data: {
        spell: {
          spellbook: true,
          ability: "cha",
          level: 1,
        },
        target: {
          override: true,
          template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" },
          affects: { count: "", type: "creature", choice: true, special: "Any creatures of your choice within range" },
          prompt: false,
        },
      },
    };
  }

  override get override(): IDDBOverrideData {
    return {
      uses: this._getUsesWithSpent({
        type: "class",
        name: "Grand Decree",
        max: "1",
        period: "lr",
      }),
    };
  }

}
