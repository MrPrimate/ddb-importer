import { ACTOR } from "../../../../config/dictionary/actor/actor";
import _MonsterFeatureSupport from "./_MonsterFeatureSupport";

/**
 * Shell Defense: the creature withdraws into its shell, gaining an AC bonus and whatever else the
 * text lists (Restrained or Prone, Speed 0, Advantage on Strength and Constitution saves,
 * Disadvantage on Dexterity saves, no reactions through midi or AC5e) until it emerges. The
 * parser's activity (its action type and any recharge) applies the benefit to the creature itself;
 * a trait that retracts as a bonus action has no parser activity, so the bonus action is set here.
 * Emerging removes the effect by hand, as no activity marks it.
 */
export default class ShellDefense extends _MonsterFeatureSupport {

  get acBonus(): string | null {
    return this.text.match(/\+(\d+) bonus to (?:its |his |her |their )?(?:AC|armor class)/i)?.[1] ?? null;
  }

  /** Abilities whose saves the text gives Advantage or Disadvantage. */
  saveAbilities(mode: "advantage" | "disadvantage"): string[] {
    const clause = this.text.match(new RegExp(`\\b${mode} on ([^.;]*?) saving throws`, "i"))?.[1] ?? "";
    return ACTOR.abilities
      .filter((ability) => new RegExp(`\\b${ability.long}\\b`, "i").test(clause))
      .map((ability) => ability.value);
  }

  get statuses(): string[] {
    return ["Restrained", "Prone"].filter((status) => new RegExp(`\\b${status}\\b`, "i").test(this.text));
  }

  /** "it can't take reactions", "it can't take any other actions or reactions" */
  get noReactions(): boolean {
    return (/can't take (?:any )?(?:other )?(?:actions or )?reactions/i).test(this.text);
  }

  override get type(): IDDBActivityType | null {
    return this.acBonus ? "utility" : null;
  }

  override get activity(): IDDBActivityData | null {
    if (!this.acBonus) return null;
    // a trait that retracts as a bonus action has no parser activity to time it
    const bonusAction = (/\bbonus action to (?:retract|withdraw)\b/i).test(this.text);
    return { targetSelf: true, noTemplate: true, ...(bonusAction ? { activationType: "bonus" as const } : {}) };
  }

  override get effects(): IDDBEffectHint[] {
    const bonus = this.acBonus;
    if (!bonus) return [];
    const C = _MonsterFeatureSupport.ChangeHelper;
    const changes: IActiveEffectChangeData[] = [
      C.unsignedAddChange(bonus, 20, "system.attributes.ac.bonus"),
      ...this.saveAbilities("advantage").map((ability) => C.advantageAbilitySaveChange(ability)),
      ...this.saveAbilities("disadvantage").map((ability) => C.disadvantageAbilitySaveChange(ability)),
      ...((/\b(?:speed (?:is|becomes) 0|has a speed of 0)\b/i).test(this.text) ? [C.movementMultiplierChange("0")] : []),
    ];
    return [
      {
        name: `${this.key}: In Shell`,
        statuses: this.statuses,
        changes,
        midiChanges: this.noReactions ? [C.midiNoReactionsChange()] : [],
        ac5eChanges: this.noReactions ? [C.ac5eNoReactionsChange()] : [],
        options: { description: `<p>Delete this effect when the creature emerges from its shell.</p><p>${this.text}</p>` },
      },
    ];
  }

}
