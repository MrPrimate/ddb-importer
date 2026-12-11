import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/** Each contact with the salt deals the printed Necrotic dice once, not the sum of every mention. */
export default class SaltOsmosis extends _MonsterFeatureSupport {

  override get activity(): IDDBActivityData | null {
    const dice = this.text.match(/\b(\d+)d(\d+) necrotic damage/i);
    if (!dice) return null;
    return {
      targetType: "self",
      noTemplate: true,
      removeDamageParts: true,
      damageParts: [_MonsterFeatureSupport.basicDamagePart({
        number: Number(dice[1]), denomination: Number(dice[2]), type: "necrotic", scalingMode: "none",
      })],
      activationCondition: "When the snail starts its turn in contact with a pound or more of salt, or a creature uses an action to sprinkle salt on it (again at the start of its next turn), unless it has withdrawn into its shell",
    };
  }

}
