import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * Overcasting lightning bolt or thunderwave rolls a die: on an odd number the blastseeker takes
 * force damage itself, on an even number the spell deals extra lightning damage to each target that
 * fails its save. The parser rolls both together, so the parsed damage keeps the spell's extra
 * lightning and the backlash is an activity of its own on the blastseeker.
 */
export default class GalvanicOvercast extends _MonsterFeatureSupport {

  get oddSentence(): string | null {
    return this.sentences(this.text).find((sentence) => (/^On an odd number\b[^.]*\btakes \d+ \(\d+d\d+\)/i).test(sentence)) ?? null;
  }

  get evenSentence(): string | null {
    return this.sentences(this.text).find((sentence) => (/^On an even number\b[^.]*\bdeals \d+ \(\d+d\d+\)/i).test(sentence)) ?? null;
  }

  get applies(): boolean {
    return this.oddSentence !== null && this.evenSentence !== null;
  }

  override get activity(): IDDBActivityData | null {
    if (!this.applies) return null;
    return {
      name: "Even Number: Extra Damage",
      activationType: "special",
      activationCondition: this.evenSentence ?? "",
      removeDamageParts: true,
      damageParts: this.damageTokens(this.evenSentence ?? "").map((token) => token.part),
      data: { target: _MonsterFeatureSupport.targetWith({ type: "creature" }) },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const sentence = this.oddSentence;
    if (!this.applies || !sentence) return [];
    const backlash = this.extra("Odd Number: Backlash", "ddbGalvanicOddBk", "damage", {
      generateDamage: true,
      damageParts: this.damageTokens(sentence).map((token) => token.part),
      // either roll of the die spends the recharge
      generateConsumption: true,
      consumptionOverride: {
        spellSlot: false,
        scaling: { allowed: false, max: "" },
        targets: [{ type: "itemUses", target: "", value: "1", scaling: { mode: "", formula: "" } }],
      },
      activationOverride: { type: "special", value: null, condition: sentence },
      targetOverride: _MonsterFeatureSupport.targetWith({ type: "self" }),
      rangeOverride: { units: "self" },
    });
    // `extra` clears consumption targets, which this roll keeps
    return [{ ...backlash, overrides: { noeffect: true } }];
  }

}
