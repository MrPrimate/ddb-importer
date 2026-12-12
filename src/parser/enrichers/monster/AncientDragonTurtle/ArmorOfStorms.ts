import _MonsterTemporaryHP from "../Generic/_MonsterTemporaryHP";
import { specialActivation } from "../../data/ActivityShapes";

/**
 * The mythic action gives the dragon turtle its temporary hit points until the start of its next
 * turn; while any remain, a creature touching it or hitting it with a melee attack (at any reach)
 * takes the Lightning damage. The action is the temporary hit points, the retaliation a special roll.
 */
export default class ArmorOfStorms extends _MonsterTemporaryHP {

  protected override get selfTarget(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData | null {
    const base = super.activity;
    return base ? { ...base, removeDamageParts: true } : null;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const [retaliation] = this.damageTokens(this.text);
    if (!retaliation || !this.healing) return [];
    return [
      this.extra("Storm Retaliation", "ddbStormRetaliat", "damage", {
        generateDamage: true,
        damageParts: [retaliation.part],
        activationOverride: specialActivation(
          "A creature touches the dragon turtle or hits it with a melee attack while any of these temporary hit points remain",
        ),
      }),
    ];
  }

}
