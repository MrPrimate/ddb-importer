import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * "Gunvald deals an extra 6 (1d12) damage when he hits a target with a weapon attack. If the target
 * is a creature, it must succeed on a DC 14 Wisdom saving throw or be frightened". His weapons
 * already roll the extra 1d12, in their own damage type, as a Conditional Attack ("if Gunvald uses
 * Menacing Blows"), so the save only frightens.
 */
export default class MenacingBlows extends _MonsterFeatureSupport {

  override get activity(): IDDBActivityData | null {
    if (!(/\bdeals an extra \d+ \(\d+d\d+\) damage when (?:he|she|it) hits\b/i).test(this.text) || !this.save()) return null;
    return { primaryOnly: true, removeDamageParts: true };
  }

}
