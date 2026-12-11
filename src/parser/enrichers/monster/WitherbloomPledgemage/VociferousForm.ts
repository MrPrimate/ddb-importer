import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * For 1 minute the pledgemage adds its Wisdom modifier to its AC while unarmored and without a
 * shield, and has Advantage on attack rolls against creatures missing hit points. The bonus action
 * applies both to itself; the Advantage needs AC5e, which can read the target's hit points. The
 * form ending early at 0 hit points is by hand.
 */
export default class VociferousForm extends _MonsterFeatureSupport {

  override get type(): IDDBActivityType {
    return _MonsterFeatureSupport.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      targetType: "self",
      noTemplate: true,
    };
  }

  override get effects(): IDDBEffectHint[] {
    const C = _MonsterFeatureSupport.ChangeHelper;
    return [
      {
        name: "Vociferous Form",
        activityTypesMatch: ["utility"],
        options: {
          durationSeconds: this.seconds(this.text),
          description: "Adds its Wisdom modifier to its AC while it isn't wearing armor or wielding a shield, and has Advantage on attack rolls against any creature missing hit points. Ends early if it is reduced to 0 hit points.",
        },
        changes: [C.addChange("@abilities.wis.mod", 20, "system.attributes.ac.bonus")],
        ac5eChanges: [
          C.ac5eChange("opponentActor.attributes.hp.value < opponentActor.attributes.hp.max", 20, "flags.automated-conditions-5e.attack.advantage"),
        ],
      },
    ];
  }

}
