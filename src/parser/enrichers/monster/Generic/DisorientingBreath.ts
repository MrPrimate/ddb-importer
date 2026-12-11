import _MonsterFeatureSupport from "./_MonsterFeatureSupport";

/**
 * A breath whose failed save makes the creature subtract a die from its attack rolls and ability
 * checks until the end of its next turn ("it must roll a d6 and reduce the total by the number
 * rolled"). The die is read from the text, as it grows with the dragon's age.
 */
export default class DisorientingBreath extends _MonsterFeatureSupport {

  get die(): string | null {
    return this.text.match(/\bmust roll a (d\d+) and reduce the total by the number rolled\b/i)?.[1] ?? null;
  }

  override get effects(): IDDBEffectHint[] {
    const die = this.die;
    if (!die) return [];
    const C = _MonsterFeatureSupport.ChangeHelper;
    const penalty = `-1${die}`;
    return [
      {
        name: `${this.key}: Disoriented`,
        activityTypesMatch: ["save"],
        options: {
          expiry: "targetEnd",
          description: `Subtracts 1${die} from its attack rolls and ability checks until the end of its next turn.`,
        },
        changes: [
          ...(["mwak", "rwak", "msak", "rsak"] as const).map((type) => C.addChange(penalty, 20, `system.rolls.attack.${type}.bonus`)),
          C.addChange(penalty, 20, "system.rolls.ability.check.bonus"),
        ],
      },
    ];
  }

}
