import _MonsterFeatureSupport from "./_MonsterFeatureSupport";

/**
 * Pounce (2014 trait): the save follows a charging hit, and the Bonus Action its text names is the
 * follow-up attack against the prone target, so the save takes a Special activation with the charge
 * as its condition, as the SRD Tiger's does. The 2024 legendary Pounce (move, then attack) and
 * wordings without a save keep the parser's activity.
 */
export default class Pounce extends _MonsterFeatureSupport {

  get charge(): { distance: string; straight: boolean; attack: string } | null {
    if (!this.parser.isSave) return null;
    const match = this.text.match(
      /moves at least (\d+) (?:feet|ft\.?)( straight)? towards? a creature and (?:then )?hits (?:(?:it|them) with )?(?:a|an|its|one) ([\w ]+?) attacks?\b/i,
    );
    if (!match) return null;
    // "hits it with its claws attack" reads as one claw attack; "its hooves" names the Hooves attack
    const attack = match[3].toLowerCase();
    return { distance: match[1], straight: !!match[2], attack: attack.endsWith("hooves") ? attack : attack.replace(/(?<!s)s$/, "") };
  }

  override get activity(): IDDBActivityData | null {
    const charge = this.charge;
    if (!charge) return null;
    return {
      activationType: "special",
      activationCondition: `Hit with a ${charge.attack} attack after moving at least ${charge.distance} feet${charge.straight ? " straight" : ""} toward the target on the same turn.`,
    };
  }

}
