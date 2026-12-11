import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * Ringlerun casts one of his staff of power's spells: a list of spells, not a roll, so the damage
 * of every listed spell is not added up into one activity.
 */
export default class StaffSpell extends _MonsterFeatureSupport {

  override get type(): IDDBActivityType {
    return _MonsterFeatureSupport.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      removeDamageParts: true,
    };
  }

}
