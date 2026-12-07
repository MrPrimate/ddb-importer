import GrimHollowStunningWeapon from "./_GrimHollowStunningWeapon";

/**
 * Corrupted Tusk-Dagger (Grim Hollow Campaign Guide): a Critical Hit deals 4d4 weapon damage rather
 * than 2d4 (2d4 extra critical damage on its attack), and forces a DC 15 Constitution save or the
 * Stunned condition until the end of the target's next turn.
 */
export default class CorruptedTuskDagger extends GrimHollowStunningWeapon {

  get stunName(): string {
    return "Corrupted Stun";
  }

  get stunCondition(): string {
    return "When you score a Critical Hit with the dagger";
  }

  override async cleanup(): Promise<void> {
    if (this.data.type !== "weapon") return;
    // dnd5e 6 reads extra critical dice from each attack activity, not the weapon
    for (const activity of Object.values(this.data.system.activities ?? {}) as I5eActivity[]) {
      if (activity.type === "attack") foundry.utils.setProperty(activity, "damage.critical.bonus", "2d4");
    }
  }

}
