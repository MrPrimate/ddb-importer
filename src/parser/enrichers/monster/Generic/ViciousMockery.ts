import SpellViciousMockery from "../../spell/ViciousMockery";

/**
 * A stat block's Vicious Mockery cantrip ("have disadvantage on the next attack roll it makes before
 * the end of its next turn"): the spell enricher's Disadvantage effect on a failed save. Wording
 * without the Disadvantage keeps the parser's output.
 */
export default class ViciousMockery extends SpellViciousMockery {

  get hasDisadvantage(): boolean {
    return (/\bdisadvantage on the next attack roll\b/i).test(this.ddbParser?.strippedHtml ?? "");
  }

  // the cantrip has one target, which the 2024 stat block wording ("one target that can hear") leaves unread
  override get activity(): IDDBActivityData | null {
    if (!this.hasDisadvantage) return null;
    return { targetType: "creature", targetCount: "1" };
  }

  override get effects(): IDDBEffectHint[] {
    return this.hasDisadvantage ? super.effects : [];
  }

}
