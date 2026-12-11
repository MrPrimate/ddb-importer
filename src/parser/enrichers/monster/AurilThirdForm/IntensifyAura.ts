import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * "Auril's Frigid Aura deals an extra 10 cold damage until the end of her next turn": the legendary
 * action strengthens the aura's later rolls and deals nothing itself, so it is a self utility. The
 * extra 10 is added to the Frigid Aura rolls by hand.
 */
export default class IntensifyAura extends _MonsterFeatureSupport {

  get intensifies(): boolean {
    return (/\bAura deals an extra \d+ \w+ damage until the end of (?:her|his|its) next turn\b/i).test(this.text);
  }

  override get type(): IDDBActivityType | null {
    return this.intensifies ? _MonsterFeatureSupport.ACTIVITY_TYPES.UTILITY : null;
  }

  override get activity(): IDDBActivityData | null {
    if (!this.intensifies) return null;
    return {
      primaryOnly: true,
      removeDamageParts: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
    };
  }

}
