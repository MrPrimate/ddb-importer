import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * "If the mending spell is cast on it, the homunculus regains 2d6 hit points": the parser's heal
 * targets the monster itself, but the hit points go to the homunculus, wherever it is when the
 * mending is cast, so the range is special rather than measured from the monster.
 */
export default class AlchemicalHomunculus extends _MonsterFeatureSupport {

  override get activity(): IDDBActivityData | null {
    if (!(/\bmending spell is cast on it\b/i).test(this.text)) return null;
    return {
      targetType: "creature",
      targetCount: "1",
      overrideTarget: true,
      rangeType: "spec",
      rangeSpecial: "The homunculus the mending is cast on",
      overrideRange: true,
      activationCondition: "The mending spell is cast on the homunculus",
    };
  }

}
