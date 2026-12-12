import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * A passive trait: 1d10 added to initiative, and Advantage on attack rolls against a creature with
 * the Frightened condition, which needs the target's conditions at the roll (AC5e only).
 */
export default class EagerBetrayer extends _MonsterFeatureSupport {

  get initiativeDie(): string | null {
    return (/\badds (\d+d\d+) to (?:his|her|its|their) initiative rolls\b/i).exec(this.text)?.[1] ?? null;
  }

  override get effects(): IDDBEffectHint[] {
    const die = this.initiativeDie;
    if (!die) return [];
    const C = _MonsterFeatureSupport.ChangeHelper;
    const frightenedAdvantage = (/\badvantage on attack rolls against any creature that has the frightened condition\b/i).test(this.text);
    return [
      {
        name: this.key,
        changes: [C.unsignedAddChange(die, 20, "system.attributes.init.roll.bonus")],
        ac5eChanges: frightenedAdvantage
          ? [C.ac5eChange("opponentActor.statuses.frightened", 20, "flags.automated-conditions-5e.attack.advantage")]
          : [],
        options: {
          transfer: true,
          description: `Adds ${die} to initiative rolls${frightenedAdvantage ? ", and has Advantage on attack rolls against any creature with the Frightened condition" : ""}.`,
        },
      },
    ];
  }

}
