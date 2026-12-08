import { DICTIONARY } from "../../../../config/_module";
import _MonsterFeatureSupport from "./_MonsterFeatureSupport";

interface IDrain {
  ability: string;
  label: string;
  /** A rolled reduction ("by 1d4") or a fixed one ("by 2"). */
  formula: string;
  /** Every amount the reduction can come to, one effect each. */
  amounts: number[];
  /** The rest that ends the reduction, when the text gives one. */
  rest: "shortRest" | "longRest" | null;
}

/**
 * A hit or touch that lowers an ability score: "the target's Strength score is reduced by 1d4.
 * The target dies if this reduces its Strength to 0. Otherwise, the reduction lasts until the
 * target finishes a short or long rest" (the Shadow's Strength Drain), "its Intelligence score
 * decreases by 1d4". As the official Shadow does, a utility rolls the reduction and carries one
 * effect per amount, for the GM to apply the one rolled. The parser's own activities stay.
 *
 * "until the target finishes a short or long rest" is dnd5e's shortRest expiry (a Long Rest ends
 * it too); a reduction with no end lasts until removed.
 */
export default class AbilityDrain extends _MonsterFeatureSupport {

  static DRAIN = new RegExp(
    `\\b(${DICTIONARY.actor.abilities.map((a) => a.long).join("|")}) score (?:is reduced|decreases|is decreased) by (\\d+d\\d+|\\d+)\\b`,
    "i",
  );

  static matches(text: string): boolean {
    return AbilityDrain.DRAIN.test(text);
  }

  get drain(): IDrain | null {
    const match = AbilityDrain.DRAIN.exec(this.text);
    if (!match) return null;
    const ability = DICTIONARY.actor.abilities.find((a) => a.long.toLowerCase() === match[1].toLowerCase());
    if (!ability) return null;
    const dice = (/^(\d+)d(\d+)$/i).exec(match[2]);
    const maximum = dice ? Number(dice[1]) * Number(dice[2]) : Number(match[2]);
    return {
      ability: ability.value,
      label: ability.value.toUpperCase(),
      formula: match[2],
      amounts: dice ? Array.from({ length: maximum }, (_, i) => i + 1) : [maximum],
      rest: (/\buntil the (?:target|creature) finishes a short or long rest\b/i).test(this.text)
        ? "shortRest"
        : (/\buntil the (?:target|creature) finishes a long rest\b/i).test(this.text) ? "longRest" : null,
    };
  }

  get activityName(): string {
    const drain = this.drain;
    return drain ? `${drain.label} Score -${drain.formula}` : "";
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const drain = this.drain;
    if (!drain) return [];
    const rolled = drain.amounts.length > 1;
    const extra = this.extra(this.activityName, `ddbAbilityDrain${drain.label.charAt(0)}`, "utility", {
      ...(rolled
        ? {
          generateRoll: true,
          rollOverride: { formula: drain.formula, name: `Decrease: ${drain.label} Score`, visible: true, prompt: false },
        }
        : {}),
      activationOverride: {
        type: "special",
        value: null,
        condition: "When the reduction applies; apply the effect for the amount rolled.",
      },
    });
    // the effects are this activity's to apply
    extra.overrides = { noConsumeTargets: true };
    return [extra];
  }

  override get keepParsedActivities(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    const drain = this.drain;
    if (!drain) return [];
    return drain.amounts.map((amount) => ({
      name: `${drain.label} Score -${amount}`,
      activityMatch: this.activityName,
      changes: [
        AbilityDrain.ChangeHelper.addChange(`-${amount}`, 20, `system.abilities.${drain.ability}.value`),
      ],
      options: {
        transfer: false,
        expiry: drain.rest,
        description: `The target's ${drain.label} score is reduced by ${amount}.`,
      },
    }));
  }

}
