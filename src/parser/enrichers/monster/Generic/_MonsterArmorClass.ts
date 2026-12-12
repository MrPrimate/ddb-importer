import _MonsterFeatureSupport from "./_MonsterFeatureSupport";
import { descriptionPatch } from "../../data/ActivityShapes";

/** Explicit AC reactions share the source guard, amount and expiry; recipients are feature-specific. */
export default abstract class _MonsterArmorClass extends _MonsterFeatureSupport {
  protected get selfTarget(): boolean {
    return false;
  }

  /** The expiry when the text names no duration. */
  protected get defaultExpiry(): T5eEffectExpiry {
    return "turnEnd";
  }

  /** A sentence added to the effect's description, for what the GM must do by hand. */
  protected get effectNote(): string | null {
    return null;
  }

  /** DAE special durations that end the benefit early. */
  protected get daeSpecialDurations(): TDAEOnlySpecialDuration[] | undefined {
    return undefined;
  }

  /**
   * "adds 2 to its AC against that attack": a bonus for the one attack, which ends as the source's
   * turn comes round and, with DAE and midi-qol, as soon as the creature is attacked (as Parry).
   */
  get oneAttack(): boolean {
    return (/\bAC against that attack\b/i).test(this.text);
  }

  get benefit(): { changes: IActiveEffectChangeData[]; expiry: T5eEffectExpiry } | null {
    // "adds 2 to its AC", "add 2 to their AC", "adds 2 to its or the ally's AC", "adds 2 to his Armor Class", "increases his AC by 6", "can increase its AC by 3",
    // "granting it a +5 bonus to its AC", "gives the target a +5 bonus to its AC",
    // "gains a +2 bonus to AC", "has a +5 bonus to AC", "grants a +2 bonus to the wearer's AC"
    const amount = this.text.match(
      /adds? (\d+) to (?:its|his|her|their)(?: or the ally's)? (?:AC|armor class)|increases? (?:its|his|her|their) (?:AC|armor class) by (\d+)|(?:gains|has|grants|granting (?:it|him|her|them)|gives (?:the target|it|him|her|them)) a \+(\d+) bonus to (?:the wearer's |its |his |her |their )?(?:AC|armor class)/i,
    );
    if (!amount) return null;
    // A melee-only stance needs attack-context filtering that a flat AC effect cannot express.
    if ((/AC against melee attack rolls/i).test(this.text)) return null;
    const expiry = (/until the start of .+?next turn/i).test(this.text) || this.oneAttack ? "sourceStart" : this.defaultExpiry;
    return {
      changes: [
        _MonsterFeatureSupport.ChangeHelper.unsignedAddChange(amount[1] ?? amount[2] ?? amount[3], 20, "system.attributes.ac.bonus"),
      ],
      expiry,
    };
  }

  override get type(): IDDBActivityType | null {
    return this.benefit ? "utility" : null;
  }

  override get activity(): IDDBActivityData | null {
    if (!this.benefit) return null;
    return {
      name: this.key,
      ...(this.selfTarget ? { targetSelf: true, noTemplate: true } : {}),
      data: { description: descriptionPatch({ value: `<p>${this.text}</p>` }) },
    };
  }

  override get effects(): IDDBEffectHint[] {
    const benefit = this.benefit;
    const daeSpecialDurations = this.daeSpecialDurations ?? (this.oneAttack ? ["isAttacked" as const] : undefined);
    return benefit
      ? [
        {
          name: `${this.key}: Benefit`,
          changes: benefit.changes,
          activityMatch: this.key,
          options: { expiry: benefit.expiry, description: this.effectNote ? `${this.text} ${this.effectNote}` : this.text },
          ...(daeSpecialDurations ? { daeSpecialDurations } : {}),
        },
      ]
      : [];
  }
}
