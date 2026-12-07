import _MonsterFeatureSupport from "./_MonsterFeatureSupport";

/**
 * Rock Catching: the giant makes the Dexterity save itself to catch a hurled rock, so the save
 * targets the giant. Wordings without a save (a reaction that reduces the damage by a roll) keep
 * the parser's activity.
 */
export default class RockCatching extends _MonsterFeatureSupport {

  override get activity(): IDDBActivityData | null {
    if (!this.parser.isSave) return null;
    return {
      targetSelf: true,
      noTemplate: true,
      activationCondition: "A rock or similar object is hurled at the giant. On a success, it catches the missile and takes no bludgeoning damage from it.",
    };
  }

}
