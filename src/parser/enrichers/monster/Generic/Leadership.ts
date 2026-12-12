import DDBEnricherData from "../../data/DDBEnricherData";
import _MonsterFeatureSupport from "./_MonsterFeatureSupport";
import { durationPatch, rangePatch, targetPatch, templatePatch } from "../../data/ActivityShapes";

/**
 * Leadership, in two shapes:
 * - "For 1 minute, the knight can utter a special command or warning whenever a nonhostile creature
 *   that it can see within 30 feet of it makes an attack roll or a saving throw. The creature can add
 *   a d4 to its roll": an emanation that follows the creature for the duration and gives its allies
 *   inside the die on attack rolls and saving throws. The creature's own rolls are not excluded,
 *   and "only one Leadership die at a time" is left to the GM.
 * - "utters a few inspiring words to one creature ... it can add a d10 to one attack roll or saving
 *   throw it makes before the start of Aurelia's next turn": the die on that creature until the
 *   start of the source's next turn.
 * "Can add" is the creature's choice, so with AC5e the die is an opt-in on the roll (the
 * single-target die is spent with the effect on the roll it is ticked on); without it the die is a
 * flat rule bonus and the one-roll limit is the GM's. Whether the creature can see or hear the
 * leader, whether the leader is incapacitated, and neutral creatures (the region's ally filter
 * picks the leader's disposition only) are left to the GM.
 * The parser's activation and uses (recharge on a rest) stay.
 */
export default class Leadership extends _MonsterFeatureSupport {

  get die(): string | null {
    return this.text.match(/\badd an? ?(d\d+) to (?:its roll|one attack roll or saving throw)/i)?.[1] ?? null;
  }

  get isAura(): boolean {
    return (/\bwhenever a nonhostile creature\b/i).test(this.text);
  }

  get radius(): string {
    return this.text.match(/within (\d+) feet/i)?.[1] ?? "30";
  }

  get changes(): IActiveEffectChangeData[] {
    const C = DDBEnricherData.ChangeHelper;
    const value = `1${this.die}`;
    return [C.ruleBonusChange("attack", value), C.ruleBonusChange("save", value)];
  }

  /**
   * AC5e opt-in bonuses: the creature ticks the die on the roll it wants it on. The single-target
   * die is for one roll, so AC5e's `once` deletes the effect when it is used.
   */
  get ac5eChanges(): IAC5eActiveEffectChangeData[] {
    const C = DDBEnricherData.ChangeHelper;
    const once = this.isAura ? "" : " once;";
    const optIn = (roll: string) => `bonus=1${this.die}; optin;${once} name=${this.key}; description=Add ${this.die} to this ${roll}`;
    return [
      C.ac5eChange(optIn("attack roll"), 20, "flags.automated-conditions-5e.attack.bonus"),
      C.ac5eChange(optIn("saving throw"), 20, "flags.automated-conditions-5e.save.bonus"),
    ];
  }

  /** the same effect twice under one name: the AC5e opt-in, or the flat bonus without AC5e */
  #effectPair(base: IDDBEffectHint): IDDBEffectHint[] {
    return [
      { ...base, ac5eOnly: true, ac5eChanges: this.ac5eChanges },
      { ...base, ac5eNever: true, changes: this.changes },
    ];
  }

  override get type(): IDDBActivityType | null {
    return this.die ? DDBEnricherData.ACTIVITY_TYPES.UTILITY : null;
  }

  override get activity(): IDDBActivityData | null {
    if (!this.die) return null;
    if (!this.isAura) {
      return {
        targetType: "ally",
        data: { range: rangePatch({ units: "ft", value: this.radius, override: true }) },
      };
    }
    const minutes = this.text.match(/\bFor (\d+) minutes?\b/i)?.[1] ?? "1";
    return {
      targetType: "ally",
      data: {
        duration: durationPatch({ units: "minute", value: minutes, override: true }),
        range: rangePatch({ units: "self", value: "", override: true }),
        target: targetPatch({
          type: "ally",
          template: templatePatch({ count: "1", contiguous: false, type: "radius", size: this.radius, units: "ft" }),
          override: true,
        }),
        behaviors: [DDBEnricherData.BehaviorHelper.applyEffect({ effects: this.key })],
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.die) return [];
    if (this.isAura) {
      return this.#effectPair({
        name: this.key,
        standalone: true,
        options: {
          description: `Add ${this.die} to attack rolls and saving throws while inside the ${this.key} emanation; a creature benefits from only one Leadership die at a time. Neutral creatures that qualify get the effect by hand.`,
        },
      });
    }
    return this.#effectPair({
      name: `${this.key}: Inspired`,
      options: {
        expiry: "sourceStart",
        description: `Add ${this.die} to one attack roll or saving throw made before the start of the source's next turn.`,
      },
    });
  }

}
