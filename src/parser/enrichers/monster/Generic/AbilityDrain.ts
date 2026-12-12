import { DICTIONARY } from "../../../../config/_module";
import RisesUnderControl from "./RisesUnderControl";
import { activityRoll, specialActivation } from "../../data/ActivityShapes";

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
export default class AbilityDrain extends RisesUnderControl {

  static DRAIN = new RegExp(
    `\\b(${DICTIONARY.actor.abilities.map((a) => a.long).join("|")}) score (?:is reduced|decreases|is decreased) by (\\d+d\\d+|\\d+)\\b`,
    "i",
  );

  static override matches(text: string): boolean {
    return AbilityDrain.DRAIN.test(text);
  }

  get drain(): IDrain | null {
    const match = AbilityDrain.DRAIN.exec(this.text);
    if (!match) return null;
    const ability = DICTIONARY.actor.abilities.find((a) => a.long.toLowerCase() === match[1].toLowerCase());
    if (!ability) return null;
    const dice = (/^(\d+)d(\d+)$/i).exec(match[2]);
    const maximum = dice ? Number(dice[1]) * Number(dice[2]) : Number(match[2]);
    // the reduction's own end, read from its sentence and the two after it, never the monster's
    // own use limit ("can't use this again until it finishes a Long Rest")
    const after = this.sentences(this.text.slice(match.index)).slice(0, 3).join(" ");
    return {
      ability: ability.value,
      label: ability.value.toUpperCase(),
      formula: match[2],
      amounts: dice ? Array.from({ length: maximum }, (_, i) => i + 1) : [maximum],
      rest: (/\buntil (?:the target|the creature|it) finishes a short or long rest\b/i).test(after)
        ? "shortRest"
        : (/\buntil (?:the target|the creature|it) finishes a long rest\b/i).test(after) ? "longRest" : null,
    };
  }

  get activityName(): string {
    const drain = this.drain;
    return drain ? `${drain.label} Score -${drain.formula}` : "";
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const drain = this.drain;
    if (!drain) return this.riseActivities;
    const rolled = drain.amounts.length > 1;
    const extra = this.extra(this.activityName, `ddbAbilityDrain${drain.label.charAt(0)}`, "utility", {
      ...(rolled
        ? {
          generateRoll: true,
          rollOverride: activityRoll({ formula: drain.formula, name: `Decrease: ${drain.label} Score` }),
        }
        : {}),
      activationOverride: specialActivation("When the reduction applies; apply the effect for the amount rolled."),
    });
    // the effects are this activity's to apply, and only they: a condition the feature's own save
    // imposes stays on the save
    extra.overrides = { noConsumeTargets: true, namedEffectsOnly: true };
    // "A Humanoid slain by this attack rises as a Shadow under the vampire's control"
    return [extra, ...this.riseActivities];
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
