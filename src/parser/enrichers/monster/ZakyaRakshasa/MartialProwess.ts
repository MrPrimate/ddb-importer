import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { specialActivation } from "../../data/ActivityShapes";

/**
 * "When the rakshasa hits a creature with a melee weapon attack, the attack deals an extra 11
 * (2d10) damage of the weapon's type, and the creature must make a DC 15 Strength saving throw":
 * the extra damage lands on the hit whatever the save, so it is a damage activity of its own, and
 * the save carries no damage. Its outcome (push, prone or a dropped item, the rakshasa's choice) is
 * by hand. The damage type follows the weapon, so the part offers the types of the rakshasa's
 * weapons (longsword and javelin) to pick from when it is rolled.
 */
export default class MartialProwess extends _MonsterFeatureSupport {

  get extraDamage(): I5eDamagePart | null {
    const match = (/\bthe attack deals an extra (\d+ \(\d+d\d+(?: ?[+-] ?\d+)?\)) damage of the weapon's type\b/i).exec(this.text);
    if (!match) return null;
    const dice = (/\((\d+)d(\d+)(?: ?([+-]) ?(\d+))?\)/).exec(match[1]);
    if (!dice) return null;
    return _MonsterFeatureSupport.basicDamagePart({
      number: Number(dice[1]),
      denomination: Number(dice[2]),
      bonus: dice[3] ? `${dice[3] === "-" ? "-" : ""}${dice[4]}` : "",
      types: ["slashing", "piercing"],
      scalingMode: "none",
      scalingNumber: null,
    });
  }

  override get activity(): IDDBActivityData | null {
    if (!this.extraDamage) return null;
    return { removeDamageParts: true };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const part = this.extraDamage;
    if (!part) return [];
    return [
      this.extra("Extra Damage", "martialProwessDm", "damage", {
        generateDamage: true,
        damageParts: [part],
        allowCritical: true,
        activationOverride: specialActivation("When the rakshasa hits a creature with a melee weapon attack"),
      }),
    ];
  }

}
