import DDBEnricherData from "../data/DDBEnricherData";
import { noExtraAttackDamage, unrestrictedDamageFormulas, weaponDamageBonus, weaponDamageEnchantment } from "./_ItemActivities";

/**
 * Giant Femur Club (Monsters of Drakkenheim), the unchosen record and one per troll dust: +1 (DDB's).
 * A variant's extra 2d6 elemental damage applies only while attuned, so it moves off the attack onto
 * a damage enchantment on the club gated on attunement. Advantage on attack rolls against Giants, which DDB
 * ships as unconditional Advantage restricted to Giants and the parser drops: with AC5e, Advantage
 * on every attack roll against a Giant while the club is equipped (and attuned, if needed); without
 * it by hand.
 */
export default class GiantFemurClub extends DDBEnricherData {

  override get activity(): IDDBActivityData | null {
    return unrestrictedDamageFormulas(this).length > 0 ? noExtraAttackDamage() : null;
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const dice = unrestrictedDamageFormulas(this);
    return [
      ...(dice.length > 0
        ? [weaponDamageEnchantment("Giant Femur Club: Troll Dust", dice.map((formula) => weaponDamageBonus(this, formula)), {
          description: "While you are attuned to the club, it deals an extra 2d6 damage of its troll dust's type to any target it hits.",
        })]
        : []),
      {
        name: "Giant Femur Club: Giant Slayer",
        ac5eOnly: true,
        ac5eChanges: [
          helper.ac5eChange("opponentActor.creatureType.includes('giant')", 20, "flags.automated-conditions-5e.attack.advantage"),
        ],
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: "Advantage on attack rolls made against Giants.",
        },
      },
    ];
  }

}
