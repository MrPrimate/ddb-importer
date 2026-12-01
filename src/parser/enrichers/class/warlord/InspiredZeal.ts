import _Warlord from "./_Warlord";

/**
 * Noble's Presence level 11. Creatures of the warlord's choice within 30 feet deal an extra 1d4
 * Radiant damage when they hit with a weapon attack; rolled here for the ally that hit.
 */
export default class InspiredZeal extends _Warlord {

  override get type(): IDDBActivityType | null {
    return _Warlord.ACTIVITY_TYPES.DAMAGE;
  }

  override get activity(): IDDBActivityData {
    return {
      activationType: "special",
      activationCondition: "An ally within 30 feet hits with a weapon attack",
      targetType: "creature",
      targetCount: 1,
      noTemplate: true,
      rangeType: "spec",
      data: {
        damage: {
          onSave: "none",
          parts: [_Warlord.basicDamagePart({ number: 1, denomination: 4, types: ["radiant"] })],
        },
      },
    };
  }

}
