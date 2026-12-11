import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * The touched creature can add a d4 to one ability check of its choice within the next 10 minutes.
 * Without DAE the bonus applies to every check until the effect expires or is removed.
 */
export default class CounselOfThePast extends _MonsterFeatureSupport {

  override get activity(): IDDBActivityData {
    return {
      targetType: "creature",
      targetCount: "1",
      noTemplate: true,
      rangeType: "touch",
      overrideRange: true,
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Counsel of the Past",
        options: {
          durationSeconds: 600,
          description: "Add 1d4 to one ability check of your choice, rolled after the d20. Remove the effect once it is used.",
        },
        changes: [_MonsterFeatureSupport.ChangeHelper.unsignedAddChange("1d4", 20, "system.rolls.ability.check.bonus")],
        daeSpecialDurations: ["isCheck", "isSkill"],
      },
    ];
  }

}
