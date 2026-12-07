import _MonsterFeatureSupport from "./_MonsterFeatureSupport";

/**
 * Heated Body: "A creature that touches the azer or hits it with a melee attack while within 5 feet
 * of it takes 5 (1d10) fire damage." The parser's damage stays, with what the creature does (a
 * touch, a hit, ending its turn grappling the monster) as its Special activation's condition, as
 * the SRD Azer, Salamander and Remorhaz copies have it. Wordings not opening "A creature that ...
 * takes N damage" keep the parser's activity.
 */
export default class HeatedBody extends _MonsterFeatureSupport {

  get trigger(): string | null {
    const match = this.text.replace(/^Heated Body\.\s*/i, "")
      .match(/^(?:A|Any) creature (?:that|who) (.+?) takes (?:\d+ \(\d+d\d+\)|\d+) \w+ damage\b/i);
    return match ? match[1].trim() : null;
  }

  override get activity(): IDDBActivityData | null {
    const trigger = this.trigger;
    if (!trigger) return null;
    return {
      activationType: "special",
      activationCondition: `When a creature ${trigger}.`,
    };
  }

}
